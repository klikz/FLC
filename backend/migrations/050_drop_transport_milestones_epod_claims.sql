-- Remove unused transport milestone, ePOD and claims feature.

DELETE FROM permissions
WHERE route_id IN (
    SELECT id FROM routes
    WHERE route IN (
        '/api/milestone-templates',
        '/api/milestone-templates/:id',
        '/api/trackings/:id/timeline',
        '/api/trackings/:id/milestones/:milestoneId',
        '/api/trackings/:id/delivery-proofs',
        '/api/transport-alerts',
        '/api/transport-alerts/:id',
        '/api/claims',
        '/api/claims/:id',
        '/api/claims/:id/files'
    )
);

DELETE FROM routes
WHERE route IN (
    '/api/milestone-templates',
    '/api/milestone-templates/:id',
    '/api/trackings/:id/timeline',
    '/api/trackings/:id/milestones/:milestoneId',
    '/api/trackings/:id/delivery-proofs',
    '/api/transport-alerts',
    '/api/transport-alerts/:id',
    '/api/claims',
    '/api/claims/:id',
    '/api/claims/:id/files'
);

DROP TABLE IF EXISTS transport_alerts CASCADE;
DROP TABLE IF EXISTS claim_files CASCADE;
DROP TABLE IF EXISTS claim_history CASCADE;
DROP TABLE IF EXISTS claims CASCADE;
DROP TABLE IF EXISTS delivery_proof_files CASCADE;
DROP TABLE IF EXISTS delivery_proofs CASCADE;
DROP TABLE IF EXISTS tracking_milestones CASCADE;
DROP TABLE IF EXISTS milestone_templates CASCADE;
