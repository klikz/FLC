package store

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

func (r *Repo) ListYurTypes(ctx context.Context) ([]models.YurType, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, name, created_at
		 FROM yur_types
		 WHERE deleted_at IS NULL
		 ORDER BY name`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.YurType, 0)
	for rows.Next() {
		var item models.YurType
		var createdAt time.Time
		if err := rows.Scan(&item.ID, &item.Name, &createdAt); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) CreateYurType(ctx context.Context, name string) (models.YurType, error) {
	var item models.YurType
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO yur_types (name)
		 VALUES ($1)
		 ON CONFLICT (name) DO UPDATE SET deleted_at = NULL
		 RETURNING id, name, created_at`,
		strings.TrimSpace(name),
	).Scan(&item.ID, &item.Name, &createdAt)
	if err != nil {
		return item, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) DeleteYurType(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE yur_types SET deleted_at = NOW()
		 WHERE id = $1 AND deleted_at IS NULL`,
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

func (r *Repo) YurTypeExistsByName(ctx context.Context, name string) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (
			SELECT 1 FROM yur_types
			WHERE LOWER(name) = LOWER($1) AND deleted_at IS NULL
		)`,
		strings.TrimSpace(name),
	).Scan(&exists)
	return exists, err
}
