package utils

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

type Utils struct {
	Store     *store.Store
	JWTSecret string
}

func NewUtils(store *store.Store, jwtSecret string) *Utils {
	return &Utils{
		Store:     store,
		JWTSecret: jwtSecret,
	}
}

func (u *Utils) Authenticate() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !u.authenticateRequest(c) {
			return
		}
		c.Next()
	}
}

func (u *Utils) CheckRole() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !u.authenticateRequest(c) {
			return
		}

		userID := c.GetInt64("user_id")
		role := c.GetString("role")

		// The role is loaded from the database, so demotions apply immediately.
		if role == "admin" {
			c.Next()
			return
		}

		route := c.FullPath()
		// Profil har bir autentifikatsiyalangan foydalanuvchi uchun ochiq (UI da yashirin).
		// Dashboard ham ochiq: har bir bo'limni handler o'zi ruxsat bo'yicha filtrlaydi.
		if route == "/api/profile" || route == "/api/dashboard" {
			c.Next()
			return
		}

		ok, err := u.Store.Repo().EnsureRouteAndCheckPermission(c.Request.Context(), userID, route)
		if err != nil || !ok {
			comment, _ := u.Store.Repo().GetRouteComment(c.Request.Context(), route)
			if comment == "" {
				comment = route
			}
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error":      route + ": no permission",
				"route":      route,
				"route_name": comment,
			})
			return
		}

		c.Next()
	}
}

func (u *Utils) authenticateRequest(c *gin.Context) bool {
	tokenString := strings.TrimSpace(c.GetHeader("Authorization"))
	tokenString = strings.TrimPrefix(tokenString, "Bearer ")
	if tokenString == "" {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing auth header"})
		return false
	}

	parsedToken, err := u.ParseToken(tokenString)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return false
	}

	userID := parsedToken.UserID
	if userID == 0 {
		userID, err = u.Store.Repo().GetUserIDByUsername(c.Request.Context(), parsedToken.Username)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
			return false
		}
	}

	user, err := u.Store.Repo().GetActiveUserAuthState(c.Request.Context(), userID)
	if err != nil || user.Username != parsedToken.Username {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return false
	}

	c.Set("username", user.Username)
	c.Set("role", user.Role)
	c.Set("user_id", user.ID)
	return true
}

func (u *Utils) ParseToken(tokenString string) (models.ParsedToken, error) {
	parsed := models.ParsedToken{}
	claims := jwt.MapClaims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		if token.Method != jwt.SigningMethodHS256 {
			return nil, errors.New("unexpected signing method")
		}
		return []byte(u.JWTSecret), nil
	})
	if err != nil || !token.Valid {
		return parsed, errors.New("invalid token")
	}
	expiresAt, err := claims.GetExpirationTime()
	if err != nil || expiresAt == nil || time.Now().After(expiresAt.Time) {
		return parsed, errors.New("expired token")
	}

	parsed.Username = strings.TrimSpace(fmtAny(claims["sub"]))
	parsed.Role = strings.TrimSpace(fmtAny(claims["role"]))
	if uid, ok := claims["user_id"].(float64); ok {
		parsed.UserID = int64(uid)
	}
	return parsed, nil
}

func (u *Utils) IssueToken(user models.User) (string, error) {
	now := time.Now()
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":     user.Username,
		"user_id": user.ID,
		"role":    user.Role,
		"iat":     now.Unix(),
		"exp":     now.Add(8 * time.Hour).Unix(),
	})
	return token.SignedString([]byte(u.JWTSecret))
}

func fmtAny(value any) string {
	if value == nil {
		return ""
	}
	switch v := value.(type) {
	case string:
		return v
	default:
		return ""
	}
}
