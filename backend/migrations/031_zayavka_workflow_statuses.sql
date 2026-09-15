-- Eski zayavkalar va ularga bog'liq yuklarni tozalash
DELETE FROM warehouse_balance_items;
DELETE FROM warehouse_kirim_items;
DELETE FROM tracking_cargo_items;
DELETE FROM trackings;
DELETE FROM zayavka_vehicle_documents;
DELETE FROM zayavka_cargo_items;
DELETE FROM zayavkas;

ALTER TABLE zayavka_statuses
DROP CONSTRAINT IF EXISTS zayavka_statuses_load_rule_check;

DROP INDEX IF EXISTS zayavka_statuses_load_rule_active_uidx;

-- Eski load_rule qiymatlarini yangilash (constraint qo'shilishidan oldin)
UPDATE zayavka_statuses
SET name = 'Chala ortildi',
    load_rule = 'chala_ortildi',
    color = '#e6b800',
    sort_order = 20
WHERE code = 'chala_ortildi';

UPDATE zayavka_statuses
SET name = 'To''liq ortildi',
    load_rule = 'toliq_ortildi',
    color = '#f57c00',
    sort_order = 30
WHERE code = 'toliq_ortildi';

UPDATE zayavka_statuses
SET load_rule = NULL
WHERE load_rule IN ('partial', 'full');

INSERT INTO zayavka_statuses (code, name, color, load_rule, sort_order) VALUES
    ('chala_omborda', 'Chala omborda', '#1565c0', 'chala_omborda', 40),
    ('toliq_omborda', 'To''liq omborda', '#1b5e20', 'toliq_omborda', 50)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    color = EXCLUDED.color,
    load_rule = EXCLUDED.load_rule,
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL;

UPDATE zayavka_statuses
SET load_rule = NULL
WHERE load_rule IS NOT NULL
  AND load_rule NOT IN (
      'none',
      'chala_ortildi',
      'toliq_ortildi',
      'chala_omborda',
      'toliq_omborda'
  );

ALTER TABLE zayavka_statuses
ADD CONSTRAINT zayavka_statuses_load_rule_check
    CHECK (
        load_rule IS NULL
        OR load_rule IN (
            'none',
            'chala_ortildi',
            'toliq_ortildi',
            'chala_omborda',
            'toliq_omborda'
        )
    );
