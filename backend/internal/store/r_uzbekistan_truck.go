package store

import (
	"context"
	"database/sql"
	"time"

	"logistics-backend/internal/models"
)

func (r *Repo) GetUzbekistanTruckSettings(ctx context.Context) (models.UzbekistanTruckSettings, error) {
	var item models.UzbekistanTruckSettings
	var updatedAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT max_weight_kg, max_volume_m3, updated_at
		 FROM uzbekistan_truck_settings
		 WHERE id = 1`,
	).Scan(&item.MaxWeightKg, &item.MaxVolumeM3, &updatedAt)
	if err != nil {
		return item, err
	}
	item.UpdatedAt = updatedAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) UpdateUzbekistanTruckSettings(
	ctx context.Context,
	request models.UpdateUzbekistanTruckSettingsRequest,
) (models.UzbekistanTruckSettings, error) {
	var item models.UzbekistanTruckSettings
	var updatedAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO uzbekistan_truck_settings (id, max_weight_kg, max_volume_m3, updated_at)
		 VALUES (1, $1, $2, NOW())
		 ON CONFLICT (id) DO UPDATE
		 SET max_weight_kg = EXCLUDED.max_weight_kg,
		     max_volume_m3 = EXCLUDED.max_volume_m3,
		     updated_at = NOW()
		 RETURNING max_weight_kg, max_volume_m3, updated_at`,
		request.MaxWeightKg,
		request.MaxVolumeM3,
	).Scan(&item.MaxWeightKg, &item.MaxVolumeM3, &updatedAt)
	if err != nil {
		return item, err
	}
	item.UpdatedAt = updatedAt.Format(time.RFC3339)
	return item, nil
}

// addCargoCostDetailAndAggregateTx writes a history row and bumps product totals.
func (r *Repo) addCargoCostDetailAndAggregateTx(
	ctx context.Context,
	tx *sql.Tx,
	cargoItemID, agentID, trackingID, transferID int64,
	shippedQuantity, amountUSD, usdCnyRate, amountCNY, weightKg, volumeM3 float64,
) error {
	unitCost := 0.0
	unitCostCNY := 0.0
	if shippedQuantity > 0 {
		unitCost = amountUSD / shippedQuantity
		unitCostCNY = amountCNY / shippedQuantity
	}
	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO cargo_unit_costs (
			cargo_item_id, agent_id, tracking_id, warehouse_transfer_id, shipped_quantity,
			amount_usd, usd_cny_rate, amount_cny, unit_cost, unit_cost_cny, weight_kg, volume_m3
		) VALUES ($1, NULLIF($2, 0), NULLIF($3, 0), NULLIF($4, 0), $5, $6, $7, $8, $9, $10, $11, $12)`,
		cargoItemID,
		agentID,
		trackingID,
		transferID,
		shippedQuantity,
		amountUSD,
		usdCnyRate,
		amountCNY,
		unitCost,
		unitCostCNY,
		weightKg,
		volumeM3,
	); err != nil {
		return err
	}

	_, err := tx.ExecContext(
		ctx,
		`UPDATE zayavka_cargo_items
		 SET total_cost_usd = total_cost_usd + $1,
		     total_cost_cny = total_cost_cny + $2,
		     avg_unit_cost_usd = CASE
		         WHEN quantity > 0 THEN (total_cost_usd + $1) / quantity
		         ELSE 0
		     END,
		     avg_unit_cost_cny = CASE
		         WHEN quantity > 0 THEN (total_cost_cny + $2) / quantity
		         ELSE 0
		     END
		 WHERE id = $3`,
		amountUSD,
		amountCNY,
		cargoItemID,
	)
	return err
}
