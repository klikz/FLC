package store

import (
	"context"
	"database/sql"
	"strings"

	"logistics-backend/internal/models"
)

func (r *Repo) insertWarehouseLedgerEntryTx(
	ctx context.Context,
	tx *sql.Tx,
	entry models.WarehouseLedgerEntry,
) (int64, error) {
	if entry.WarehouseID <= 0 {
		return 0, ErrInvalidCashMovement
	}
	currency := normalizeCurrency(entry.Currency)
	amountUSD := roundMoney(entry.AmountUSD)
	amountCNY := roundMoney(entry.AmountCNY)
	if amountUSD <= 0.004 && amountCNY <= 0.004 {
		return 0, ErrInvalidCashMovement
	}
	if amountCNY > 0.004 && amountUSD <= 0.004 {
		currency = CurrencyCNY
		amountUSD = 0
	} else if amountUSD > 0.004 && amountCNY <= 0.004 {
		currency = CurrencyUSD
		amountCNY = 0
	} else if currency != CurrencyCNY {
		currency = CurrencyUSD
	}
	if entry.Direction != models.WarehouseLedgerDirectionPlus &&
		entry.Direction != models.WarehouseLedgerDirectionMinus {
		return 0, ErrInvalidCashMovement
	}
	var id int64
	err := tx.QueryRowContext(ctx,
		`INSERT INTO warehouse_ledger_entries (
			warehouse_id, entry_type, direction, currency,
			amount_usd, usd_cny_rate, amount_cny,
			tracking_id, warehouse_transfer_id, zayavka_id,
			comment, created_by
		) VALUES (
			$1, $2, $3, $4,
			$5, $6, $7,
			NULLIF($8, 0), NULLIF($9, 0), NULLIF($10, 0),
			NULLIF($11, ''), NULLIF($12, 0)
		) RETURNING id`,
		entry.WarehouseID, entry.EntryType, entry.Direction, currency,
		amountUSD, entry.UsdCnyRate, amountCNY,
		entry.TrackingID, entry.WarehouseTransferID, entry.ZayavkaID,
		strings.TrimSpace(entry.Comment), entry.CreatedBy,
	).Scan(&id)
	return id, err
}

func (r *Repo) createWarehouseLedgerEntryTx(
	ctx context.Context, tx *sql.Tx, entry models.WarehouseLedgerEntry,
) error {
	_, err := r.insertWarehouseLedgerEntryTx(ctx, tx, entry)
	return err
}

func ensureWarehouseExistsTx(ctx context.Context, tx *sql.Tx, warehouseID int64) error {
	var exists bool
	if err := tx.QueryRowContext(ctx,
		`SELECT EXISTS(SELECT 1 FROM warehouses WHERE id = $1 AND deleted_at IS NULL)`, warehouseID,
	).Scan(&exists); err != nil {
		return err
	}
	if !exists {
		return ErrInvalidCashMovement
	}
	return nil
}

func (r *Repo) trackingWarehouseRemainingTx(ctx context.Context, tx *sql.Tx, trackingID int64) (usd, cny float64, err error) {
	err = tx.QueryRowContext(ctx,
		`SELECT round((COALESCE(e.charged_usd, 0) - COALESCE(p.paid_usd, 0))::numeric, 2)::float8,
		        round((COALESCE(e.charged_cny, 0) - COALESCE(p.paid_cny, 0))::numeric, 2)::float8
		 FROM (SELECT 1) dummy
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS charged_usd, SUM(amount_cny) AS charged_cny
			FROM warehouse_ledger_entries
		 WHERE entry_type IN ($2, $3) AND voided_at IS NULL AND tracking_id = $1
			GROUP BY tracking_id
		 ) e ON true
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM warehouse_ledger_entries
			WHERE voided_at IS NULL AND tracking_id = $1
			  AND entry_type = $4 AND direction = $5
			GROUP BY tracking_id
		 ) p ON true`,
		trackingID,
		models.WarehouseLedgerEntryTypeTrackingCharge,
		models.WarehouseLedgerEntryTypeExtraCharge,
		models.WarehouseLedgerEntryTypePayment,
		models.WarehouseLedgerDirectionMinus,
	).Scan(&usd, &cny)
	return roundMoney(usd), roundMoney(cny), err
}

func (r *Repo) transferWarehouseRemainingTx(ctx context.Context, tx *sql.Tx, transferID int64) (usd, cny float64, err error) {
	err = tx.QueryRowContext(ctx,
		`SELECT round((COALESCE(e.charged_usd, 0) - COALESCE(p.paid_usd, 0))::numeric, 2)::float8,
		        round((COALESCE(e.charged_cny, 0) - COALESCE(p.paid_cny, 0))::numeric, 2)::float8
		 FROM (SELECT 1) dummy
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS charged_usd, SUM(amount_cny) AS charged_cny
			FROM warehouse_ledger_entries
		 WHERE entry_type IN ($2, $3) AND voided_at IS NULL AND warehouse_transfer_id = $1
			GROUP BY warehouse_transfer_id
		 ) e ON true
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM warehouse_ledger_entries
			WHERE voided_at IS NULL AND warehouse_transfer_id = $1
			  AND entry_type = $4 AND direction = $5
			GROUP BY warehouse_transfer_id
		 ) p ON true`,
		transferID,
		models.WarehouseLedgerEntryTypeTransferCharge,
		models.WarehouseLedgerEntryTypeExtraCharge,
		models.WarehouseLedgerEntryTypePayment,
		models.WarehouseLedgerDirectionMinus,
	).Scan(&usd, &cny)
	return roundMoney(usd), roundMoney(cny), err
}
