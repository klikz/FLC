-- Tan narx: USD va CNY alohida (convert yo'q).
ALTER TABLE cargo_unit_costs
    ADD COLUMN IF NOT EXISTS unit_cost_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE zayavka_cargo_items
    ADD COLUMN IF NOT EXISTS avg_unit_cost_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

UPDATE cargo_unit_costs
SET unit_cost_cny = CASE
    WHEN shipped_quantity > 0 THEN round((amount_cny / shipped_quantity)::numeric, 6)::float8
    ELSE 0
END
WHERE COALESCE(unit_cost_cny, 0) = 0 AND COALESCE(amount_cny, 0) > 0;

UPDATE zayavka_cargo_items
SET avg_unit_cost_cny = CASE
    WHEN quantity > 0 THEN round((total_cost_cny / quantity)::numeric, 6)::float8
    ELSE 0
END
WHERE COALESCE(avg_unit_cost_cny, 0) = 0 AND COALESCE(total_cost_cny, 0) > 0;
