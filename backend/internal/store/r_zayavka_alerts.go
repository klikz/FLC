package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

var ErrInvalidArrivalDate = errors.New("invalid expected arrival date")

func parseExpectedArrivalDate(raw string, loadingDate time.Time) (time.Time, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return time.Time{}, ErrInvalidArrivalDate
	}
	expectedArrivalDate, err := time.Parse("2006-01-02", value)
	if err != nil {
		return time.Time{}, ErrInvalidArrivalDate
	}
	if expectedArrivalDate.Before(loadingDate) {
		return time.Time{}, ErrInvalidArrivalDate
	}
	return expectedArrivalDate, nil
}

func formatOptionalDate(value sql.NullTime) string {
	if !value.Valid {
		return ""
	}
	return value.Time.Format("2006-01-02")
}

func (r *Repo) ListZayavkaAlerts(ctx context.Context) (models.ZayavkaAlertsResponse, error) {
	overdue, err := r.listOverdueArrivals(ctx)
	if err != nil {
		return models.ZayavkaAlertsResponse{}, err
	}

	openExceptions, err := r.listGlobalOpenExceptions(ctx)
	if err != nil {
		return models.ZayavkaAlertsResponse{}, err
	}

	response := models.ZayavkaAlertsResponse{
		Summary: models.ZayavkaAlertsSummary{
			OverdueTotal:        len(overdue),
			OpenExceptionsTotal: len(openExceptions),
			Total:               len(overdue) + len(openExceptions),
		},
		OverdueArrivals: overdue,
		OpenExceptions:  openExceptions,
	}
	return response, nil
}

func (r *Repo) listOverdueArrivals(ctx context.Context) ([]models.ZayavkaAlertOverdueItem, error) {
	trackingItems, err := r.listOverdueTrackingArrivals(ctx)
	if err != nil {
		return nil, err
	}
	transferItems, err := r.listOverdueTransferArrivals(ctx)
	if err != nil {
		return nil, err
	}
	loadingItems, err := r.listOverdueLoadingAlerts(ctx)
	if err != nil {
		return nil, err
	}

	items := make([]models.ZayavkaAlertOverdueItem, 0, len(trackingItems)+len(transferItems)+len(loadingItems))
	items = append(items, loadingItems...)
	items = append(items, trackingItems...)
	items = append(items, transferItems...)
	return items, nil
}

func (r *Repo) listOverdueLoadingAlerts(ctx context.Context) ([]models.ZayavkaAlertOverdueItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT z.id,
		        COALESCE(z.general_name, ''),
		        z.cargo_ready_at,
		        z.status,
		        COALESCE(st.name, z.status),
		        GREATEST((CURRENT_DATE - z.cargo_ready_at::DATE)::INT, 1)
		 FROM zayavkas z
		 LEFT JOIN zayavka_statuses st ON st.code = z.status AND st.deleted_at IS NULL
		 WHERE z.active = TRUE
		   AND z.cargo_ready_at IS NOT NULL
		   AND z.cargo_ready_at::DATE < CURRENT_DATE
		   AND z.status IN ('pending', 'chala_ortildi')
		 ORDER BY z.cargo_ready_at ASC, z.id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.ZayavkaAlertOverdueItem, 0)
	for rows.Next() {
		var item models.ZayavkaAlertOverdueItem
		var cargoReadyAt time.Time
		if err := rows.Scan(
			&item.ZayavkaID,
			&item.ZayavkaName,
			&cargoReadyAt,
			&item.Status,
			&item.StatusName,
			&item.DaysOverdue,
		); err != nil {
			return nil, err
		}
		item.Type = models.ZayavkaAlertTypeOverdueLoading
		item.EntityID = item.ZayavkaID
		item.CargoReadyAt = cargoReadyAt.Format("2006-01-02")
		item.ExpectedArrivalDate = cargoReadyAt.Format("2006-01-02")
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) listOverdueTrackingArrivals(ctx context.Context) ([]models.ZayavkaAlertOverdueItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id,
		        COALESCE(t.zayavka_id, 0),
		        COALESCE(z.general_name, ''),
		        COALESCE(a.name, ''),
		        t.car_number,
		        COALESCE(t.warehouse_id, 0),
		        COALESCE(w.name, ''),
		        t.loading_date,
		        t.expected_arrival_date,
		        (CURRENT_DATE - t.expected_arrival_date)::INT
		 FROM trackings t
		 LEFT JOIN zayavkas z ON z.id = t.zayavka_id
		 LEFT JOIN warehouses w ON w.id = t.warehouse_id
		 LEFT JOIN agents a ON a.id = t.agent_id
		 WHERE t.expected_arrival_date IS NOT NULL
		   AND t.expected_arrival_date < CURRENT_DATE
		   AND EXISTS (
		       SELECT 1
		       FROM tracking_cargo_items tci
		       WHERE tci.tracking_id = t.id
		         AND tci.shipped_quantity > 0
		         AND NOT EXISTS (
		             SELECT 1
		             FROM warehouse_kirim_items k
		             WHERE k.warehouse_id = t.warehouse_id
		               AND k.cargo_item_id = tci.cargo_item_id
		               AND k.accepted_quantity + k.rejected_quantity >= tci.shipped_quantity
		         )
		   )
		 ORDER BY t.expected_arrival_date ASC, t.id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.ZayavkaAlertOverdueItem, 0)
	for rows.Next() {
		var item models.ZayavkaAlertOverdueItem
		var loadingDate time.Time
		var expectedArrivalDate time.Time
		if err := rows.Scan(
			&item.EntityID,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.AgentName,
			&item.CarNumber,
			&item.WarehouseID,
			&item.WarehouseName,
			&loadingDate,
			&expectedArrivalDate,
			&item.DaysOverdue,
		); err != nil {
			return nil, err
		}
		item.Type = models.ZayavkaAlertTypeOverdueTracking
		item.LoadingDate = loadingDate.Format("2006-01-02")
		item.ExpectedArrivalDate = expectedArrivalDate.Format("2006-01-02")
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) listOverdueTransferArrivals(ctx context.Context) ([]models.ZayavkaAlertOverdueItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id,
		        COALESCE((
		            SELECT tl.zayavka_id
		            FROM warehouse_transfer_lines tl
		            WHERE tl.transfer_id = t.id
		            ORDER BY tl.id
		            LIMIT 1
		        ), 0),
		        COALESCE((
		            SELECT z.general_name
		            FROM warehouse_transfer_lines tl
		            JOIN zayavkas z ON z.id = tl.zayavka_id
		            WHERE tl.transfer_id = t.id
		            ORDER BY tl.id
		            LIMIT 1
		        ), ''),
		        COALESCE(t.driver_name, ''),
		        t.car_number,
		        t.to_warehouse_id,
		        COALESCE(tw.name, ''),
		        COALESCE(fw.name, ''),
		        t.loading_date,
		        t.expected_arrival_date,
		        t.status,
		        (CURRENT_DATE - t.expected_arrival_date)::INT
		 FROM warehouse_transfers t
		 LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
		 LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
		 WHERE t.expected_arrival_date IS NOT NULL
		   AND t.expected_arrival_date < CURRENT_DATE
		   AND t.status <> 'received'
		 ORDER BY t.expected_arrival_date ASC, t.id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.ZayavkaAlertOverdueItem, 0)
	for rows.Next() {
		var item models.ZayavkaAlertOverdueItem
		var loadingDate time.Time
		var expectedArrivalDate time.Time
		if err := rows.Scan(
			&item.EntityID,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.AgentName,
			&item.CarNumber,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.FromWarehouseName,
			&loadingDate,
			&expectedArrivalDate,
			&item.Status,
			&item.DaysOverdue,
		); err != nil {
			return nil, err
		}
		item.Type = models.ZayavkaAlertTypeOverdueTransfer
		item.LoadingDate = loadingDate.Format("2006-01-02")
		item.ExpectedArrivalDate = expectedArrivalDate.Format("2006-01-02")
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) listGlobalOpenExceptions(ctx context.Context) ([]models.WarehouseException, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT e.id,
		        e.grn_line_id,
		        e.warehouse_id,
		        COALESCE(w.name, ''),
		        COALESCE(w.warehouse_type, ''),
		        COALESCE(
		            t.car_number,
		            ship.car_number,
		            xfer.car_number,
		            ''
		        ),
		        COALESCE(a.name, ship.agent_name, ''),
		        e.zayavka_id,
		        COALESCE(z.general_name, ''),
		        e.cargo_item_id,
		        COALESCE(c.name, ''),
		        e.exception_code,
		        e.quantity,
		        e.status,
		        COALESCE(e.comment, ''),
		        COALESCE(e.created_by, 0),
		        e.created_by_username,
		        COALESCE(e.resolved_by, 0),
		        COALESCE(e.resolved_by_username, ''),
		        e.resolved_at,
		        COALESCE(e.resolution_comment, ''),
		        e.created_at
		 FROM warehouse_exceptions e
		 LEFT JOIN warehouses w ON w.id = e.warehouse_id
		 LEFT JOIN zayavkas z ON z.id = e.zayavka_id
		 LEFT JOIN zayavka_cargo_items c ON c.id = e.cargo_item_id
		 LEFT JOIN warehouse_grn_lines gl ON gl.id = e.grn_line_id
		 LEFT JOIN warehouse_grn g ON g.id = gl.grn_id
		 LEFT JOIN trackings t ON t.id = g.tracking_id
		 LEFT JOIN agents a ON a.id = t.agent_id
		 LEFT JOIN LATERAL (
		     SELECT tr.car_number,
		            COALESCE(ag.name, '') AS agent_name
		     FROM tracking_cargo_items tci
		     JOIN trackings tr ON tr.id = tci.tracking_id
		     LEFT JOIN agents ag ON ag.id = tr.agent_id
		     WHERE tci.cargo_item_id = e.cargo_item_id
		     ORDER BY tr.id DESC
		     LIMIT 1
		 ) ship ON TRUE
		 LEFT JOIN LATERAL (
		     SELECT wt.car_number
		     FROM warehouse_transfer_lines wtl
		     JOIN warehouse_transfers wt ON wt.id = wtl.transfer_id
		     WHERE wtl.cargo_item_id = e.cargo_item_id
		     ORDER BY wt.id DESC
		     LIMIT 1
		 ) xfer ON TRUE
		 WHERE e.status <> 'resolved'
		 ORDER BY e.created_at DESC, e.id DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseException, 0)
	for rows.Next() {
		var item models.WarehouseException
		var resolvedAt sql.NullTime
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.GRNLineID,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.WarehouseType,
			&item.CarNumber,
			&item.AgentName,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.CargoItemID,
			&item.CargoName,
			&item.ExceptionCode,
			&item.Quantity,
			&item.Status,
			&item.Comment,
			&item.CreatedBy,
			&item.CreatedByUsername,
			&item.ResolvedBy,
			&item.ResolvedByUsername,
			&resolvedAt,
			&item.ResolutionComment,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		if resolvedAt.Valid {
			item.ResolvedAt = resolvedAt.Time.Format(time.RFC3339)
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func validateAndParseArrivalDates(
	loadingDateRaw string,
	expectedArrivalDateRaw string,
) (time.Time, time.Time, error) {
	loadingDate, err := time.Parse("2006-01-02", strings.TrimSpace(loadingDateRaw))
	if err != nil {
		return time.Time{}, time.Time{}, fmt.Errorf("invalid loading date")
	}
	expectedArrivalDate, err := parseExpectedArrivalDate(expectedArrivalDateRaw, loadingDate)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	return loadingDate, expectedArrivalDate, nil
}
