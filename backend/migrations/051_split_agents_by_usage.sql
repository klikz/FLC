ALTER TABLE agents
    ADD COLUMN IF NOT EXISTS agent_type TEXT NOT NULL DEFAULT 'tracking';

UPDATE agents
SET agent_type = 'tracking'
WHERE agent_type IS NULL OR btrim(agent_type) = '';

ALTER TABLE agents
    DROP CONSTRAINT IF EXISTS agents_name_key;

DROP INDEX IF EXISTS agents_name_key;

ALTER TABLE agents
    DROP CONSTRAINT IF EXISTS agents_agent_type_check;

ALTER TABLE agents
    ADD CONSTRAINT agents_agent_type_check
    CHECK (agent_type IN ('tracking', 'transfer'));

CREATE UNIQUE INDEX IF NOT EXISTS agents_name_type_active_uidx
    ON agents (LOWER(name), agent_type)
    WHERE deleted_at IS NULL;
