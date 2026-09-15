ALTER TABLE zayavkas
    ADD COLUMN IF NOT EXISTS cargo_ready_at TIMESTAMPTZ;

ALTER TABLE zayavkas
    ADD COLUMN IF NOT EXISTS volume_m3 DOUBLE PRECISION NOT NULL DEFAULT 0;

UPDATE zayavkas
SET volume_m3 = volume_length * volume_width * volume_height
WHERE volume_m3 = 0
  AND (volume_length <> 0 OR volume_width <> 0 OR volume_height <> 0);

ALTER TABLE zayavka_cargo_items
    ADD COLUMN IF NOT EXISTS weight DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE zayavka_cargo_items
    ADD COLUMN IF NOT EXISTS volume_m3 DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE zayavka_cargo_items
    DROP CONSTRAINT IF EXISTS zayavka_cargo_items_weight_nonnegative_check;

ALTER TABLE zayavka_cargo_items
    ADD CONSTRAINT zayavka_cargo_items_weight_nonnegative_check
    CHECK (weight >= 0);

ALTER TABLE zayavka_cargo_items
    DROP CONSTRAINT IF EXISTS zayavka_cargo_items_volume_m3_nonnegative_check;

ALTER TABLE zayavka_cargo_items
    ADD CONSTRAINT zayavka_cargo_items_volume_m3_nonnegative_check
    CHECK (volume_m3 >= 0);

ALTER TABLE zayavkas
    DROP CONSTRAINT IF EXISTS zayavkas_volume_m3_nonnegative_check;

ALTER TABLE zayavkas
    ADD CONSTRAINT zayavkas_volume_m3_nonnegative_check
    CHECK (volume_m3 >= 0);
