-- Personas ficticias de H1 (specs/005, data-model.md). Solo en local y staging.
-- Si Flyway lo repite, no cambia lo que ya existe (H1-E5).
INSERT INTO identity.branch (id, name, status) VALUES
    ('01940000-0000-7000-8000-000000000101', 'Miraflores', 'ACTIVO'),
    ('01940000-0000-7000-8000-000000000102', 'San Isidro', 'ACTIVO'),
    ('01940000-0000-7000-8000-000000000103', 'Surco', 'ACTIVO')
ON CONFLICT DO NOTHING;

-- Solo asigna sucursales a quien se crea ahora: así no regresa una asignación quitada a mano
WITH created AS (
    INSERT INTO identity.app_user (id, keycloak_sub, display_name, status) VALUES
        ('01940000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000201', 'Ana Torres', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000002', '01940000-0000-7000-8000-000000000202', 'Luis Rojas', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000003', '01940000-0000-7000-8000-000000000203', 'Rocío Salinas', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000004', '01940000-0000-7000-8000-000000000204', 'Pedro Díaz', 'INACTIVO')
    ON CONFLICT DO NOTHING
    RETURNING id
)
INSERT INTO identity.user_branch (user_id, branch_id)
SELECT created.id, assignment.branch_id
FROM created
JOIN (VALUES
    ('01940000-0000-7000-8000-000000000001'::uuid, '01940000-0000-7000-8000-000000000101'::uuid),
    ('01940000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000102'),
    ('01940000-0000-7000-8000-000000000002', '01940000-0000-7000-8000-000000000101'),
    ('01940000-0000-7000-8000-000000000004', '01940000-0000-7000-8000-000000000101')
) AS assignment (user_id, branch_id) ON assignment.user_id = created.id;
