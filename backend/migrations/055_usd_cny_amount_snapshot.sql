-- USD is the UI/input currency; CNY is derived and frozen per row with usd_cny_rate.

ALTER TABLE china_truck_settings
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 7.2;

ALTER TABLE china_truck_settings
    DROP CONSTRAINT IF EXISTS china_truck_settings_usd_cny_rate_positive_check;

ALTER TABLE china_truck_settings
    ADD CONSTRAINT china_truck_settings_usd_cny_rate_positive_check
    CHECK (usd_cny_rate > 0);

UPDATE china_truck_settings
SET usd_cny_rate = 7.2
WHERE usd_cny_rate IS NULL OR usd_cny_rate <= 0;

-- trackings
ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS extra_costs_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

-- tracking_cargo_items
ALTER TABLE tracking_cargo_items
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE tracking_cargo_items
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

-- cargo_unit_costs
ALTER TABLE cargo_unit_costs
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE cargo_unit_costs
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

-- warehouse_exceptions
ALTER TABLE warehouse_exceptions
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_exceptions
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

-- agent_ledger_entries
ALTER TABLE agent_ledger_entries
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE agent_ledger_entries
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

DO $$
DECLARE
    default_rate DOUBLE PRECISION;
BEGIN
    SELECT usd_cny_rate INTO default_rate FROM china_truck_settings WHERE id = 1;
    IF default_rate IS NULL OR default_rate <= 0 THEN
        default_rate := 7.2;
    END IF;

    UPDATE trackings
    SET usd_cny_rate = default_rate
    WHERE usd_cny_rate IS NULL OR usd_cny_rate <= 0;

    UPDATE trackings
    SET amount_usd = ROUND((amount_cny / NULLIF(usd_cny_rate, 0))::numeric, 2)
    WHERE (amount_usd IS NULL OR amount_usd = 0)
      AND amount_cny <> 0
      AND usd_cny_rate > 0;

    UPDATE trackings
    SET extra_costs_usd = ROUND((extra_costs_cny / NULLIF(usd_cny_rate, 0))::numeric, 2)
    WHERE (extra_costs_usd IS NULL OR extra_costs_usd = 0)
      AND extra_costs_cny <> 0
      AND usd_cny_rate > 0;

    UPDATE tracking_cargo_items tci
    SET usd_cny_rate = COALESCE(NULLIF(t.usd_cny_rate, 0), default_rate)
    FROM trackings t
    WHERE t.id = tci.tracking_id
      AND (tci.usd_cny_rate IS NULL OR tci.usd_cny_rate <= 0);

    UPDATE tracking_cargo_items
    SET amount_usd = ROUND((amount_cny / NULLIF(usd_cny_rate, 0))::numeric, 2)
    WHERE (amount_usd IS NULL OR amount_usd = 0)
      AND amount_cny <> 0
      AND usd_cny_rate > 0;

    UPDATE cargo_unit_costs
    SET usd_cny_rate = default_rate
    WHERE usd_cny_rate IS NULL OR usd_cny_rate <= 0;

    UPDATE cargo_unit_costs
    SET amount_usd = ROUND((amount_cny / NULLIF(usd_cny_rate, 0))::numeric, 2)
    WHERE (amount_usd IS NULL OR amount_usd = 0)
      AND amount_cny <> 0
      AND usd_cny_rate > 0;

    -- unit_cost becomes USD per unit (was previously CNY-based)
    UPDATE cargo_unit_costs
    SET unit_cost = CASE
        WHEN shipped_quantity > 0 THEN amount_usd / shipped_quantity
        ELSE 0
    END
    WHERE amount_usd <> 0;

    UPDATE warehouse_exceptions
    SET usd_cny_rate = default_rate
    WHERE usd_cny_rate IS NULL OR usd_cny_rate <= 0;

    UPDATE warehouse_exceptions
    SET amount_usd = ROUND((amount_cny / NULLIF(usd_cny_rate, 0))::numeric, 2)
    WHERE (amount_usd IS NULL OR amount_usd = 0)
      AND amount_cny <> 0
      AND usd_cny_rate > 0;

    UPDATE agent_ledger_entries
    SET usd_cny_rate = default_rate
    WHERE usd_cny_rate IS NULL OR usd_cny_rate <= 0;

    UPDATE agent_ledger_entries
    SET amount_usd = ROUND((amount_cny / NULLIF(usd_cny_rate, 0))::numeric, 2)
    WHERE (amount_usd IS NULL OR amount_usd = 0)
      AND amount_cny <> 0
      AND usd_cny_rate > 0;
END $$;

ALTER TABLE trackings
    DROP CONSTRAINT IF EXISTS trackings_amount_usd_nonnegative_check;
ALTER TABLE trackings
    ADD CONSTRAINT trackings_amount_usd_nonnegative_check CHECK (amount_usd >= 0);

ALTER TABLE trackings
    DROP CONSTRAINT IF EXISTS trackings_extra_costs_usd_nonnegative_check;
ALTER TABLE trackings
    ADD CONSTRAINT trackings_extra_costs_usd_nonnegative_check CHECK (extra_costs_usd >= 0);

ALTER TABLE tracking_cargo_items
    DROP CONSTRAINT IF EXISTS tracking_cargo_items_amount_usd_nonnegative_check;
ALTER TABLE tracking_cargo_items
    ADD CONSTRAINT tracking_cargo_items_amount_usd_nonnegative_check CHECK (amount_usd >= 0);

ALTER TABLE cargo_unit_costs
    DROP CONSTRAINT IF EXISTS cargo_unit_costs_amount_usd_nonnegative_check;
ALTER TABLE cargo_unit_costs
    ADD CONSTRAINT cargo_unit_costs_amount_usd_nonnegative_check CHECK (amount_usd >= 0);

ALTER TABLE warehouse_exceptions
    DROP CONSTRAINT IF EXISTS warehouse_exceptions_amount_usd_nonnegative_check;
ALTER TABLE warehouse_exceptions
    ADD CONSTRAINT warehouse_exceptions_amount_usd_nonnegative_check CHECK (amount_usd >= 0);

ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_amount_usd_check;
ALTER TABLE agent_ledger_entries
    ADD CONSTRAINT agent_ledger_entries_amount_usd_check CHECK (amount_usd >= 0);
