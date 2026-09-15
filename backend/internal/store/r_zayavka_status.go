package store

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

func (r *Repo) ListZayavkaStatuses(ctx context.Context) ([]models.ZayavkaStatus, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT code, name, color, load_rule, sort_order, created_at
		 FROM zayavka_statuses
		 WHERE deleted_at IS NULL
		 ORDER BY sort_order, name`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.ZayavkaStatus, 0)
	for rows.Next() {
		var item models.ZayavkaStatus
		var loadRule sql.NullString
		var createdAt time.Time
		if err := rows.Scan(
			&item.Code,
			&item.Name,
			&item.Color,
			&loadRule,
			&item.SortOrder,
			&createdAt,
		); err != nil {
			return nil, err
		}
		if loadRule.Valid {
			value := loadRule.String
			item.LoadRule = &value
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) CreateZayavkaStatus(ctx context.Context, request models.CreateZayavkaStatusRequest) (models.ZayavkaStatus, error) {
	var item models.ZayavkaStatus
	var loadRule sql.NullString
	var createdAt time.Time

	code := strings.TrimSpace(strings.ToLower(request.Code))
	name := strings.TrimSpace(request.Name)
	color := strings.TrimSpace(request.Color)
	var loadRuleValue any
	if request.LoadRule != nil {
		rule := strings.TrimSpace(strings.ToLower(*request.LoadRule))
		if rule == "" {
			loadRuleValue = nil
		} else {
			loadRuleValue = rule
		}
	}

	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO zayavka_statuses (code, name, color, load_rule, sort_order)
		 VALUES ($1, $2, $3, $4, $5)
		 ON CONFLICT (code) DO UPDATE
		 SET name = EXCLUDED.name,
		     color = EXCLUDED.color,
		     load_rule = EXCLUDED.load_rule,
		     sort_order = EXCLUDED.sort_order,
		     deleted_at = NULL
		 RETURNING code, name, color, load_rule, sort_order, created_at`,
		code,
		name,
		color,
		loadRuleValue,
		request.SortOrder,
	).Scan(&item.Code, &item.Name, &item.Color, &loadRule, &item.SortOrder, &createdAt)
	if err != nil {
		return item, err
	}
	if loadRule.Valid {
		value := loadRule.String
		item.LoadRule = &value
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) DeleteZayavkaStatus(ctx context.Context, code string) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE zayavka_statuses SET deleted_at = NOW()
		 WHERE code = $1 AND deleted_at IS NULL`,
		strings.TrimSpace(strings.ToLower(code)),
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

func (r *Repo) GetStatusCodeByLoadRule(ctx context.Context, tx *sql.Tx, loadRule string) (string, error) {
	var code string
	err := tx.QueryRowContext(
		ctx,
		`SELECT code FROM zayavka_statuses
		 WHERE load_rule = $1 AND deleted_at IS NULL
		 LIMIT 1`,
		loadRule,
	).Scan(&code)
	return code, err
}
