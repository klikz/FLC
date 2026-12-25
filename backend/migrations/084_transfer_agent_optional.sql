-- Yo'lkira endi agent qarzi emas: transferda agent majburiy emas.
ALTER TABLE cargo_unit_costs ALTER COLUMN agent_id DROP NOT NULL;
