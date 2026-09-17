package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"

	"logistics-backend/internal/models"
)

func (r *Repo) GetUserByUsername(ctx context.Context, username string) (models.User, error) {
	var user models.User
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT id, username, role, created_at
		 FROM users
		 WHERE username = $1 AND deleted_at IS NULL`,
		username,
	).Scan(&user.ID, &user.Username, &user.Role, &createdAt)
	if err != nil {
		return user, err
	}
	user.CreatedAt = createdAt.Format(time.RFC3339)
	return user, nil
}

func (r *Repo) GetActiveUserAuthState(ctx context.Context, id int64) (models.User, error) {
	var user models.User
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT id, username, role
		 FROM users
		 WHERE id = $1 AND deleted_at IS NULL`,
		id,
	).Scan(&user.ID, &user.Username, &user.Role)
	return user, err
}

func (r *Repo) GetUserIDByUsername(ctx context.Context, username string) (int64, error) {
	var id int64
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT id FROM users WHERE username = $1 AND deleted_at IS NULL`,
		username,
	).Scan(&id)
	return id, err
}

func (r *Repo) Login(ctx context.Context, username, password string) (models.User, error) {
	var user models.User
	var createdAt time.Time
	var storedPassword string
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT id, username, password, role, created_at
		 FROM users
		 WHERE username = $1 AND deleted_at IS NULL`,
		username,
	).Scan(&user.ID, &user.Username, &storedPassword, &user.Role, &createdAt)
	if err != nil {
		return user, err
	}
	if err := bcrypt.CompareHashAndPassword([]byte(storedPassword), []byte(password)); err != nil {
		// Upgrade legacy plaintext passwords after the first successful login.
		if strings.HasPrefix(storedPassword, "$2") || storedPassword != password {
			return models.User{}, sql.ErrNoRows
		}
		hash, hashErr := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
		if hashErr != nil {
			return models.User{}, hashErr
		}
		if _, updateErr := r.store.db.ExecContext(
			ctx,
			`UPDATE users SET password = $1 WHERE id = $2 AND password = $3`,
			string(hash),
			user.ID,
			storedPassword,
		); updateErr != nil {
			return models.User{}, updateErr
		}
	}
	user.CreatedAt = createdAt.Format(time.RFC3339)
	return user, nil
}

func (r *Repo) HashLegacyPasswords(ctx context.Context) error {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, password
		 FROM users
		 WHERE password NOT LIKE '$2%'`,
	)
	if err != nil {
		return err
	}

	type legacyPassword struct {
		id       int64
		password string
	}
	legacy := make([]legacyPassword, 0)
	for rows.Next() {
		var item legacyPassword
		if err := rows.Scan(&item.id, &item.password); err != nil {
			_ = rows.Close()
			return err
		}
		legacy = append(legacy, item)
	}
	if err := rows.Close(); err != nil {
		return err
	}
	if err := rows.Err(); err != nil {
		return err
	}

	for _, item := range legacy {
		hash, err := bcrypt.GenerateFromPassword([]byte(item.password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		if _, err := r.store.db.ExecContext(
			ctx,
			`UPDATE users
			 SET password = $1
			 WHERE id = $2 AND password = $3`,
			string(hash),
			item.id,
			item.password,
		); err != nil {
			return err
		}
	}
	return nil
}

func (r *Repo) GrantAllRoutesToUser(ctx context.Context, userID int64) error {
	_, err := r.store.db.ExecContext(
		ctx,
		`INSERT INTO permissions (user_id, route_id)
		 SELECT $1, r.id
		 FROM routes r
		 ON CONFLICT (user_id, route_id) DO NOTHING`,
		userID,
	)
	return err
}

func (r *Repo) GrantProfileRouteToUser(ctx context.Context, userID int64) error {
	_, err := r.store.db.ExecContext(
		ctx,
		`INSERT INTO permissions (user_id, route_id)
		 SELECT $1, r.id FROM routes r WHERE r.route = '/api/profile'
		 ON CONFLICT (user_id, route_id) DO NOTHING`,
		userID,
	)
	return err
}

func (r *Repo) EnsureRouteAndCheckPermission(ctx context.Context, userID int64, route string) (bool, error) {
	ok, err := r.UserHasRoute(ctx, userID, route)
	if err != nil {
		return false, err
	}
	if !ok {
		return false, errors.New("no permission")
	}
	return true, nil
}

func (r *Repo) UserHasRoute(ctx context.Context, userID int64, route string) (bool, error) {
	var ok bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (
			SELECT 1
			FROM permissions p
			JOIN routes r ON r.id = p.route_id
			WHERE p.user_id = $1 AND r.route = $2
		)`,
		userID,
		route,
	).Scan(&ok)
	if err != nil {
		return false, err
	}
	return ok, nil
}

func (r *Repo) ListGrantedRoutePaths(ctx context.Context, userID int64) ([]string, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT r.route
		 FROM permissions p
		 JOIN routes r ON r.id = p.route_id
		 WHERE p.user_id = $1
		 ORDER BY r.route`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]string, 0)
	for rows.Next() {
		var route string
		if err := rows.Scan(&route); err != nil {
			return nil, err
		}
		result = append(result, route)
	}
	return result, rows.Err()
}

func (r *Repo) GetUserPermissionsByID(ctx context.Context, userID int64) ([]models.Permission, error) {
	rows, err := r.store.db.QueryContext(ctx, `
		SELECT r.id,
		       r.route,
		       COALESCE(r.comment, ''),
		       CASE WHEN p.user_id IS NOT NULL THEN TRUE ELSE FALSE END AS is_flag
		FROM routes r
		LEFT JOIN permissions p
		  ON p.route_id = r.id AND p.user_id = $1
		WHERE r.is_hidden = FALSE
		ORDER BY r.route`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]models.Permission, 0)
	for rows.Next() {
		var item models.Permission
		if err := rows.Scan(&item.ID, &item.Route, &item.Comment, &item.IsFlag); err != nil {
			return nil, err
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func (r *Repo) AddUserPermission(ctx context.Context, userID, routeID int64) error {
	_, err := r.store.db.ExecContext(
		ctx,
		`INSERT INTO permissions (user_id, route_id) VALUES ($1, $2)
		 ON CONFLICT (user_id, route_id) DO NOTHING`,
		userID,
		routeID,
	)
	if err != nil {
		return err
	}
	return r.grantLinkedFinanceViews(ctx, userID, routeID)
}

// grantLinkedFinanceViews: tracking/ombor operatsion ruxsati berilganda pul ko'rinishini ham ochadi.
func (r *Repo) grantLinkedFinanceViews(ctx context.Context, userID, routeID int64) error {
	var route string
	err := r.store.db.QueryRowContext(ctx, `SELECT route FROM routes WHERE id = $1`, routeID).Scan(&route)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}

	var financeRoute string
	switch route {
	case "/api/trackings", "/api/trackings/:id":
		financeRoute = "/api/finance/view-tracking-amounts"
	case "/api/warehouses/:id/balance",
		"/api/warehouses/:id/balance/:balanceItemId",
		"/api/warehouse-transfers",
		"/api/warehouse-transfers/:id":
		financeRoute = "/api/finance/view-warehouse-costs"
	default:
		return nil
	}

	_, err = r.store.db.ExecContext(ctx,
		`INSERT INTO permissions (user_id, route_id)
		 SELECT $1, r.id FROM routes r WHERE r.route = $2
		 ON CONFLICT (user_id, route_id) DO NOTHING`,
		userID, financeRoute,
	)
	return err
}

func (r *Repo) DeleteUserPermission(ctx context.Context, userID, routeID int64) error {
	_, err := r.store.db.ExecContext(
		ctx,
		`DELETE FROM permissions WHERE user_id = $1 AND route_id = $2`,
		userID,
		routeID,
	)
	return err
}

func (r *Repo) ListUsers(ctx context.Context) ([]models.User, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, username, role, created_at
		 FROM users
		 WHERE deleted_at IS NULL
		 ORDER BY id`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	users := make([]models.User, 0)
	for rows.Next() {
		var user models.User
		var createdAt time.Time
		if err := rows.Scan(&user.ID, &user.Username, &user.Role, &createdAt); err != nil {
			return nil, err
		}
		user.CreatedAt = createdAt.Format(time.RFC3339)
		users = append(users, user)
	}
	return users, rows.Err()
}

func (r *Repo) GetUserByID(ctx context.Context, id int64) (models.User, error) {
	var user models.User
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT id, username, role, created_at
		 FROM users WHERE id = $1 AND deleted_at IS NULL`,
		id,
	).Scan(&user.ID, &user.Username, &user.Role, &createdAt)
	if err != nil {
		return user, err
	}
	user.CreatedAt = createdAt.Format(time.RFC3339)
	return user, nil
}

func (r *Repo) CreateUser(ctx context.Context, username, password, role string) (models.User, error) {
	var user models.User
	var createdAt time.Time
	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return user, err
	}
	err = r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO users (username, password, role)
		 VALUES ($1, $2, $3)
		 RETURNING id, username, role, created_at`,
		username,
		string(passwordHash),
		role,
	).Scan(&user.ID, &user.Username, &user.Role, &createdAt)
	if err != nil {
		return user, err
	}
	user.CreatedAt = createdAt.Format(time.RFC3339)

	// Admin gets every route; regular users get profile (hidden, required after login).
	if strings.EqualFold(role, "admin") {
		if err := r.GrantAllRoutesToUser(ctx, user.ID); err != nil {
			return user, err
		}
	} else if err := r.GrantProfileRouteToUser(ctx, user.ID); err != nil {
		return user, err
	}
	return user, nil
}

func (r *Repo) UpdateUserRole(ctx context.Context, id int64, role string) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE users SET role = $1 WHERE id = $2 AND deleted_at IS NULL`,
		role,
		id,
	)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}
	if strings.EqualFold(role, "admin") {
		return r.GrantAllRoutesToUser(ctx, id)
	}
	return nil
}

func (r *Repo) UpdateUserPassword(ctx context.Context, id int64, password string) error {
	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE users SET password = $1 WHERE id = $2 AND deleted_at IS NULL`,
		string(passwordHash),
		id,
	)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (r *Repo) DeleteUser(ctx context.Context, id int64, currentUsername string) error {
	var username string
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT username FROM users WHERE id = $1 AND deleted_at IS NULL`,
		id,
	).Scan(&username)
	if err != nil {
		return err
	}
	if username == currentUsername {
		return errors.New("cannot delete yourself")
	}

	newUsername := fmt.Sprintf("%s_%s", username, uuid.NewString())
	_, err = r.store.db.ExecContext(
		ctx,
		`UPDATE users SET username = $1, deleted_at = NOW() WHERE id = $2`,
		newUsername,
		id,
	)
	return err
}

func (r *Repo) ListShipments(ctx context.Context) ([]map[string]string, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT order_number, status, route FROM shipments ORDER BY id`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	shipments := make([]map[string]string, 0)
	for rows.Next() {
		var orderNumber, status, route string
		if err := rows.Scan(&orderNumber, &status, &route); err != nil {
			return nil, err
		}
		shipments = append(shipments, map[string]string{
			"id":     orderNumber,
			"status": status,
			"route":  route,
		})
	}
	return shipments, rows.Err()
}

func (r *Repo) DashboardMetrics(ctx context.Context) (map[string]int, error) {
	var activeDrivers, pendingShipments, deliveredToday int
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT active_drivers, pending_shipments, delivered_today
		 FROM delivery_metrics
		 ORDER BY id DESC
		 LIMIT 1`,
	).Scan(&activeDrivers, &pendingShipments, &deliveredToday)
	if err != nil {
		return nil, err
	}
	return map[string]int{
		"activeDrivers":    activeDrivers,
		"pendingShipments": pendingShipments,
		"deliveredToday":   deliveredToday,
	}, nil
}

func (r *Repo) GetRouteComment(ctx context.Context, route string) (string, error) {
	var comment string
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT COALESCE(comment, '') FROM routes WHERE route = $1`,
		route,
	).Scan(&comment)
	if err != nil {
		return route, err
	}
	if comment == "" {
		return route, nil
	}
	return comment, nil
}

func (r *Repo) IsDuplicateKey(err error) bool {
	if err == nil {
		return false
	}
	return strings.Contains(err.Error(), "duplicate key") ||
		strings.Contains(err.Error(), "unique constraint")
}
