CREATE TABLE IF NOT EXISTS tracking_extra_cost_entries (
    id BIGSERIAL PRIMARY KEY,
    tracking_id BIGINT NOT NULL REFERENCES trackings(id) ON DELETE CASCADE,
    amount_usd DOUBLE PRECISION NOT NULL,
    amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
    comment TEXT NOT NULL,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT tracking_extra_cost_entries_amount_usd_positive_check CHECK (amount_usd > 0),
    CONSTRAINT tracking_extra_cost_entries_comment_nonempty_check CHECK (length(btrim(comment)) > 0)
);

CREATE INDEX IF NOT EXISTS tracking_extra_cost_entries_tracking_id_idx
    ON tracking_extra_cost_entries (tracking_id, created_at DESC, id DESC);

INSERT INTO tracking_extra_cost_entries (
    tracking_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by, created_at
)
SELECT
    t.id,
    t.extra_costs_usd,
    t.extra_costs_cny,
    t.usd_cny_rate,
    'Mavjud qo''shimcha xarajat',
    t.created_by,
    t.created_at
FROM trackings t
WHERE t.extra_costs_usd > 0
  AND NOT EXISTS (
      SELECT 1
      FROM tracking_extra_cost_entries e
      WHERE e.tracking_id = t.id
  );

UPDATE routes
SET comment = 'Tracking qo''shimcha xarajat qo''shish'
WHERE route = '/api/trackings/:id/extra-costs';
