CREATE TABLE IF NOT EXISTS warehouse_transfer_extra_cost_entries (
    id BIGSERIAL PRIMARY KEY,
    warehouse_transfer_id BIGINT NOT NULL REFERENCES warehouse_transfers(id) ON DELETE CASCADE,
    amount_usd DOUBLE PRECISION NOT NULL,
    amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
    comment TEXT NOT NULL,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT warehouse_transfer_extra_cost_entries_amount_usd_positive_check CHECK (amount_usd > 0),
    CONSTRAINT warehouse_transfer_extra_cost_entries_comment_nonempty_check CHECK (length(btrim(comment)) > 0)
);

CREATE INDEX IF NOT EXISTS warehouse_transfer_extra_cost_entries_transfer_id_idx
    ON warehouse_transfer_extra_cost_entries (warehouse_transfer_id, created_at DESC, id DESC);

INSERT INTO warehouse_transfer_extra_cost_entries (
    warehouse_transfer_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by, created_at
)
SELECT
    t.id,
    t.extra_costs_usd,
    t.extra_costs_cny,
    t.usd_cny_rate,
    'Mavjud qo''shimcha xarajat',
    t.created_by,
    t.created_at
FROM warehouse_transfers t
WHERE t.extra_costs_usd > 0
  AND NOT EXISTS (
      SELECT 1
      FROM warehouse_transfer_extra_cost_entries e
      WHERE e.warehouse_transfer_id = t.id
  );

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouse-transfers/:id/extra-costs', 'Transfer qo''shimcha xarajat qo''shish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.deleted_at IS NULL
  AND r.route = '/api/warehouse-transfers/:id/extra-costs'
ON CONFLICT (user_id, route_id) DO NOTHING;
