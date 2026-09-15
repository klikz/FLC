package store

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

func (r *Repo) ListSuppliers(ctx context.Context) ([]models.Supplier, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, name, created_at
		 FROM suppliers
		 WHERE deleted_at IS NULL
		 ORDER BY name`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Supplier, 0)
	for rows.Next() {
		var item models.Supplier
		var createdAt time.Time
		if err := rows.Scan(&item.ID, &item.Name, &createdAt); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) CreateSupplier(ctx context.Context, name string) (models.Supplier, error) {
	var item models.Supplier
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO suppliers (name)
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

func (r *Repo) DeleteSupplier(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE suppliers SET deleted_at = NOW()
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

func (r *Repo) ListReceivers(ctx context.Context) ([]models.Receiver, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, name, created_at
		 FROM receivers
		 WHERE deleted_at IS NULL
		 ORDER BY name`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Receiver, 0)
	for rows.Next() {
		var item models.Receiver
		var createdAt time.Time
		if err := rows.Scan(&item.ID, &item.Name, &createdAt); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) CreateReceiver(ctx context.Context, name string) (models.Receiver, error) {
	var item models.Receiver
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO receivers (name)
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

func (r *Repo) DeleteReceiver(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE receivers SET deleted_at = NOW()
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
