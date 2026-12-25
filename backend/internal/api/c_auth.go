package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"

	"logistics-backend/internal/logger"
	"logistics-backend/internal/models"
)

func isPasswordTooShort(err error) bool {
	var ve validator.ValidationErrors
	if !errors.As(err, &ve) {
		return false
	}
	for _, fe := range ve {
		if fe.Field() == "Password" && (fe.Tag() == "min" || fe.Tag() == "required") {
			return fe.Tag() == "min"
		}
	}
	return false
}

func (s *ServerModel) Login(c *gin.Context) {
	var request models.LoginRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	user, err := s.Store.Repo().Login(c.Request.Context(), request.Username, request.Password)
	if err != nil {
		if err == sql.ErrNoRows {
			logger.Warn().
				Str("username", request.Username).
				Str("ip", c.ClientIP()).
				Msg("login failed")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
			return
		}
		logger.Error().Err(err).Str("username", request.Username).Msg("login database error")
		s.abortDB(c, err)
		return
	}

	token, err := s.Utils.IssueToken(user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "cannot issue token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user": gin.H{
			"id":       user.ID,
			"username": user.Username,
			"role":     user.Role,
		},
	})

	logger.Info().
		Str("username", user.Username).
		Str("role", user.Role).
		Str("ip", c.ClientIP()).
		Msg("login success")
}

func (s *ServerModel) Profile(c *gin.Context) {
	role := s.currentRole(c)
	userID := c.GetInt64("user_id")
	finance := gin.H{
		"view_tracking_amounts": s.canViewTrackingAmounts(c),
		"view_warehouse_costs":  s.canViewWarehouseCosts(c),
	}
	response := gin.H{
		"username": s.currentUsername(c),
		"role":     role,
		"finance":  finance,
		"permissions": gin.H{
			"zayavka_rename_after_loading": s.userHasRoute(c, zayavkaRenameRoute),
		},
	}
	if role != "admin" && userID > 0 {
		if routes, err := s.Store.Repo().ListGrantedRoutePaths(c.Request.Context(), userID); err == nil {
			response["granted_routes"] = routes
		}
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) UsersList(c *gin.Context) {
	users, err := s.Store.Repo().ListUsers(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"users": users})
}

func (s *ServerModel) CreateUser(c *gin.Context) {
	var request models.CreateUserRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	user, err := s.Store.Repo().CreateUser(
		c.Request.Context(),
		request.Username,
		request.Password,
		request.Role,
	)
	if err != nil {
		if s.Store.Repo().IsDuplicateKey(err) {
			c.JSON(http.StatusConflict, gin.H{"error": "username already exists"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{"user": user})

	logger.Info().
		Int64("user_id", user.ID).
		Str("username", user.Username).
		Str("role", user.Role).
		Str("actor", s.currentUsername(c)).
		Msg("user created")
}

func (s *ServerModel) UserDetail(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	user, err := s.Store.Repo().GetUserByID(c.Request.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	response := gin.H{"user": user}
	if s.currentRole(c) == "admin" {
		permissions, err := s.Store.Repo().GetUserPermissionsByID(c.Request.Context(), id)
		if err != nil {
			s.abortDB(c, err)
			return
		}
		response["permissions"] = permissions
	}

	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) UpdateUserRole(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.UpdateRoleRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	if err := s.Store.Repo().UpdateUserRole(c.Request.Context(), id, request.Role); err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"role": request.Role})

	logger.Info().
		Int64("user_id", id).
		Str("role", request.Role).
		Str("actor", s.currentUsername(c)).
		Msg("user role updated")
}

func (s *ServerModel) UpdateUserPassword(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.UpdatePasswordRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		if isPasswordTooShort(err) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "password too short"})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	request.Password = strings.TrimSpace(request.Password)
	if len(request.Password) < 8 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "password too short"})
		return
	}

	if err := s.Store.Repo().UpdateUserPassword(c.Request.Context(), id, request.Password); err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "password updated"})

	logger.Info().
		Int64("user_id", id).
		Str("actor", s.currentUsername(c)).
		Msg("user password updated")
}

func (s *ServerModel) DeleteUser(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	if err := s.Store.Repo().DeleteUser(c.Request.Context(), id, s.currentUsername(c)); err != nil {
		if err.Error() == "cannot delete yourself" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "cannot delete yourself"})
			return
		}
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "user deleted"})

	logger.Info().
		Int64("user_id", id).
		Str("actor", s.currentUsername(c)).
		Msg("user deleted")
}

func (s *ServerModel) UserPermissions(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	permissions, err := s.Store.Repo().GetUserPermissionsByID(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"permissions": permissions})
}

func (s *ServerModel) ChangeUserPermission(c *gin.Context) {
	targetUserID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.ChangePermissionRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	if request.Status {
		err = s.Store.Repo().AddUserPermission(c.Request.Context(), targetUserID, request.RouteID)
	} else {
		err = s.Store.Repo().DeleteUserPermission(c.Request.Context(), targetUserID, request.RouteID)
	}
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": request.Status})
}
