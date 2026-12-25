package store

import "context"

// WipeOperationalData barcha operatsion ma'lumotni (zayavka, tracking, ombor, ledger, kassa)
// bitta tranzaksiyada tozalaydi. Master ma'lumotlar (users, agents, receivers, warehouses...) saqlanadi.
// Balans va qarzlar shu jadvallardan hisoblanadi, shuning uchun ular ham nolga tushadi.
func (r *Repo) WipeOperationalData(ctx context.Context) error {
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `TRUNCATE TABLE
		cash_movements,
		agent_ledger_entries,
		warehouse_ledger_entries,
		cargo_unit_costs,
		warehouse_transfer_extra_cost_entries,
		warehouse_transfer_lines,
		warehouse_transfers,
		warehouse_chiqim_transactions,
		warehouse_gdn_lines,
		warehouse_gdn,
		warehouse_exceptions,
		warehouse_grn_lines,
		warehouse_grn,
		warehouse_kirim_transactions,
		warehouse_balance_items,
		warehouse_kirim_items,
		tracking_extra_cost_entries,
		tracking_cargo_items,
		trackings,
		zayavka_vehicle_documents,
		zayavka_cargo_items,
		zayavkas
		RESTART IDENTITY`); err != nil {
		return err
	}
	return tx.Commit()
}
