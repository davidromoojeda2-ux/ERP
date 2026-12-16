-- Personas ficticias de H1 (specs/005, data-model.md) con sus perfiles (specs/007, research R19).
-- Solo en local y staging. Si Flyway lo repite, no cambia lo que ya existe (H1-E5).
INSERT INTO identity.branch (id, name, status) VALUES
    ('01940000-0000-7000-8000-000000000101', 'Miraflores', 'ACTIVO'),
    ('01940000-0000-7000-8000-000000000102', 'San Isidro', 'ACTIVO'),
    ('01940000-0000-7000-8000-000000000103', 'Surco', 'ACTIVO')
ON CONFLICT DO NOTHING;

-- Solo asigna perfiles a quien se crea ahora o llega de H1 con su usuario y su perfil provisionales, que se
-- reemplazan una sola vez: así no regresa una asignación quitada a mano
WITH from_h1 AS (
    UPDATE identity.app_user
    SET username = person.username, search_key = person.search_key
    FROM (VALUES
        ('01940000-0000-7000-8000-000000000001'::uuid, 'ana', 'ana torres ana'),
        ('01940000-0000-7000-8000-000000000002', 'luis', 'luis rojas luis'),
        ('01940000-0000-7000-8000-000000000003', 'rocio', 'rocio salinas rocio'),
        ('01940000-0000-7000-8000-000000000004', 'pedro', 'pedro diaz pedro')
    ) AS person (id, username, search_key)
    WHERE app_user.id = person.id AND app_user.username LIKE 'p-%'
    RETURNING app_user.id
),
provisional AS (
    DELETE FROM identity.user_profile USING from_h1, identity.profile
    WHERE user_profile.user_id = from_h1.id AND profile.id = user_profile.profile_id AND profile.code = 'VENDEDOR'
),
created AS (
    INSERT INTO identity.app_user (id, keycloak_sub, username, display_name, search_key, status) VALUES
        ('01940000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000201', 'ana', 'Ana Torres', 'ana torres ana', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000002', '01940000-0000-7000-8000-000000000202', 'luis', 'Luis Rojas', 'luis rojas luis', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000003', '01940000-0000-7000-8000-000000000203', 'rocio', 'Rocío Salinas', 'rocio salinas rocio', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000004', '01940000-0000-7000-8000-000000000204', 'pedro', 'Pedro Díaz', 'pedro diaz pedro', 'INACTIVO')
    ON CONFLICT DO NOTHING
    RETURNING id
)
INSERT INTO identity.user_profile (id, user_id, profile_id, branch_id)
SELECT uuidv7(), person.id, profile.id, assignment.branch_id
FROM (SELECT id FROM created UNION ALL SELECT id FROM from_h1) AS person
JOIN (VALUES
    ('01940000-0000-7000-8000-000000000001'::uuid, 'SUPERVISOR', '01940000-0000-7000-8000-000000000101'::uuid),
    ('01940000-0000-7000-8000-000000000001', 'SUPERVISOR', '01940000-0000-7000-8000-000000000102'),
    ('01940000-0000-7000-8000-000000000002', 'CAJERO', '01940000-0000-7000-8000-000000000101'),
    ('01940000-0000-7000-8000-000000000004', 'ALMACENERO', '01940000-0000-7000-8000-000000000101')
) AS assignment (user_id, profile_code, branch_id) ON assignment.user_id = person.id
JOIN identity.profile ON profile.code = assignment.profile_code;
