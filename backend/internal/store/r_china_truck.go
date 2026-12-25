package store

import (
	"context"
	"errors"
	"math"
	"time"

	"logistics-backend/internal/models"
)

var (
	ErrWeightCapacityExceeded = errors.New("weight capacity exceeded")
	ErrVolumeCapacityExceeded = errors.New("volume capacity exceeded")
	ErrAmountMismatch         = errors.New("amount mismatch")
)

func (r *Repo) GetChinaTruckSettings(ctx context.Context) (models.ChinaTruckSettings, error) {
	var item models.ChinaTruckSettings
	var updatedAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT max_weight_kg, max_volume_m3, usd_cny_rate, updated_at
		 FROM china_truck_settings
		 WHERE id = 1`,
	).Scan(&item.MaxWeightKg, &item.MaxVolumeM3, &item.UsdCnyRate, &updatedAt)
	if err != nil {
		return item, err
	}
	item.UpdatedAt = updatedAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) UpdateChinaTruckSettings(
	ctx context.Context,
	request models.UpdateChinaTruckSettingsRequest,
) (models.ChinaTruckSettings, error) {
	var item models.ChinaTruckSettings
	var updatedAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO china_truck_settings (id, max_weight_kg, max_volume_m3, usd_cny_rate, updated_at)
		 VALUES (1, $1, $2, $3, NOW())
		 ON CONFLICT (id) DO UPDATE
		 SET max_weight_kg = EXCLUDED.max_weight_kg,
		     max_volume_m3 = EXCLUDED.max_volume_m3,
		     usd_cny_rate = EXCLUDED.usd_cny_rate,
		     updated_at = NOW()
		 RETURNING max_weight_kg, max_volume_m3, usd_cny_rate, updated_at`,
		request.MaxWeightKg,
		request.MaxVolumeM3,
		request.UsdCnyRate,
	).Scan(&item.MaxWeightKg, &item.MaxVolumeM3, &item.UsdCnyRate, &updatedAt)
	if err != nil {
		return item, err
	}
	item.UpdatedAt = updatedAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) ListCargoUnitCosts(ctx context.Context, agentID, cargoItemID, trackingID, warehouseTransferID int64) ([]models.CargoUnitCost, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT c.id,
		        c.cargo_item_id,
		        COALESCE(ci.name, ''),
		        COALESCE(c.agent_id, 0),
		        COALESCE(a.name, ''),
		        COALESCE(c.tracking_id, 0),
		        COALESCE(c.warehouse_transfer_id, 0),
		        COALESCE(ci.zayavka_id, 0),
		        c.shipped_quantity,
		        c.amount_usd,
		        c.usd_cny_rate,
		        c.amount_cny,
		        c.unit_cost,
		        COALESCE(c.unit_cost_cny, 0),
		        c.weight_kg,
		        c.volume_m3,
		        c.created_at
		 FROM cargo_unit_costs c
		 LEFT JOIN zayavka_cargo_items ci ON ci.id = c.cargo_item_id
		 LEFT JOIN agents a ON a.id = c.agent_id
		 WHERE ($1 = 0 OR c.agent_id = $1)
		   AND ($2 = 0 OR c.cargo_item_id = $2)
		   AND ($3 = 0 OR c.tracking_id = $3)
		   AND ($4 = 0 OR c.warehouse_transfer_id = $4)
		 ORDER BY c.created_at DESC, c.id DESC
		 LIMIT 500`,
		agentID,
		cargoItemID,
		trackingID,
		warehouseTransferID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.CargoUnitCost, 0)
	for rows.Next() {
		var item models.CargoUnitCost
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.CargoItemID,
			&item.CargoName,
			&item.AgentID,
			&item.AgentName,
			&item.TrackingID,
			&item.WarehouseTransferID,
			&item.ZayavkaID,
			&item.ShippedQuantity,
			&item.AmountUSD,
			&item.UsdCnyRate,
			&item.AmountCNY,
			&item.UnitCost,
			&item.UnitCostCNY,
			&item.WeightKg,
			&item.VolumeM3,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func amountsMatch(expected, actual float64) bool {
	return math.Abs(expected-actual) < 0.01
}
