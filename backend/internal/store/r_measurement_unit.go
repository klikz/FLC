package store

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

func (r *Repo) ListMeasurementUnits(ctx context.Context) ([]models.MeasurementUnit, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, name, short_name, created_at
		 FROM measurement_units
		 WHERE deleted_at IS NULL
		 ORDER BY name`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	units := make([]models.MeasurementUnit, 0)
	for rows.Next() {
		var unit models.MeasurementUnit
		var createdAt time.Time
		if err := rows.Scan(&unit.ID, &unit.Name, &unit.ShortName, &createdAt); err != nil {
			return nil, err
		}
		unit.CreatedAt = createdAt.Format(time.RFC3339)
		units = append(units, unit)
	}
	return units, rows.Err()
}

func (r *Repo) CreateMeasurementUnit(ctx context.Context, name, shortName string) (models.MeasurementUnit, error) {
	var unit models.MeasurementUnit
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO measurement_units (name, short_name)
		 VALUES ($1, $2)
		 ON CONFLICT (short_name) DO UPDATE SET name = EXCLUDED.name, deleted_at = NULL
		 RETURNING id, name, short_name, created_at`,
		strings.TrimSpace(name),
		strings.TrimSpace(shortName),
	).Scan(&unit.ID, &unit.Name, &unit.ShortName, &createdAt)
	if err != nil {
		return unit, err
	}
	unit.CreatedAt = createdAt.Format(time.RFC3339)
	return unit, nil
}

func (r *Repo) DeleteMeasurementUnit(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE measurement_units SET deleted_at = NOW()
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
