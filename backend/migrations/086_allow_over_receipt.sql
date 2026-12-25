-- Tashqi omborga faktda rejadan (ortilgandan) ko'p mahsulot kelishi mumkin,
-- shuning uchun "qabul + rad <= ortilgan" cheklovi olib tashlanadi.
ALTER TABLE warehouse_kirim_items
DROP CONSTRAINT IF EXISTS warehouse_kirim_items_accounting_check;
