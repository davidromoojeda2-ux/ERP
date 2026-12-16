-- Personas ficticias de los escenarios de CU-19 (specs/007, spec.md). Solo para las pruebas.
INSERT INTO identity.branch (id, name, status) VALUES
    ('01940000-0000-7000-8000-000000000101', 'Miraflores', 'ACTIVO'),
    ('01940000-0000-7000-8000-000000000102', 'San Isidro', 'ACTIVO'),
    ('01940000-0000-7000-8000-000000000104', 'Centro', 'ACTIVO');

INSERT INTO identity.app_user (id, keycloak_sub, username, display_name, search_key, status, phone_connected_at) VALUES
    ('01940000-0000-7000-8000-000000000010', '01940000-0000-7000-8000-000000000210', 'eparedes', 'Elena Paredes', 'elena paredes eparedes', 'ACTIVO', now()),
    ('01940000-0000-7000-8000-000000000011', '01940000-0000-7000-8000-000000000211', 'bluna', 'Beatriz Luna', 'beatriz luna bluna', 'ACTIVO', now()),
    ('01940000-0000-7000-8000-000000000012', '01940000-0000-7000-8000-000000000212', 'jramos', 'Jorge Ramos', 'jorge ramos jramos', 'ACTIVO', NULL),
    ('01940000-0000-7000-8000-000000000013', '01940000-0000-7000-8000-000000000213', 'rbenavides', 'Raúl Benavides', 'raul benavides rbenavides', 'ACTIVO', now()),
    ('01940000-0000-7000-8000-000000000014', '01940000-0000-7000-8000-000000000214', 'atorres', 'Ana Torres', 'ana torres atorres', 'ACTIVO', NULL),
    ('01940000-0000-7000-8000-000000000015', '01940000-0000-7000-8000-000000000215', 'hsalas', 'Hugo Salas', 'hugo salas hsalas', 'ACTIVO', NULL),
    ('01940000-0000-7000-8000-000000000016', '01940000-0000-7000-8000-000000000216', 'pleon', 'Patricia León', 'patricia leon pleon', 'ACTIVO', NULL),
    ('01940000-0000-7000-8000-000000000017', '01940000-0000-7000-8000-000000000217', 'scampos', 'Silvia Campos', 'silvia campos scampos', 'ACTIVO', NULL),
    ('01940000-0000-7000-8000-000000000018', '01940000-0000-7000-8000-000000000218', 'mhuaman', 'Marco Huamán', 'marco huaman mhuaman', 'ACTIVO', NULL),
    ('01940000-0000-7000-8000-000000000019', '01940000-0000-7000-8000-000000000219', 'rsalinas', 'Rocío Salinas', 'rocio salinas rsalinas', 'ACTIVO', NULL);

-- «Jefe de tienda» lo creó Elena copiando Supervisor
INSERT INTO identity.profile (id, name, name_key, status, created_by, updated_by) VALUES
    ('01940000-0000-7000-8000-000000000303', 'Jefe de tienda', 'jefe de tienda', 'ACTIVO',
     '01940000-0000-7000-8000-000000000010', '01940000-0000-7000-8000-000000000010');
INSERT INTO identity.profile_permission (profile_id, permission_code)
SELECT '01940000-0000-7000-8000-000000000303', permission_code
FROM identity.profile_permission
JOIN identity.profile ON profile.id = profile_permission.profile_id AND profile.code = 'SUPERVISOR';
INSERT INTO identity.profile_limit (profile_id, limit_type, value)
SELECT '01940000-0000-7000-8000-000000000303', limit_type, value
FROM identity.profile_limit
JOIN identity.profile ON profile.id = profile_limit.profile_id AND profile.code = 'SUPERVISOR';

INSERT INTO identity.user_profile (id, user_id, profile_id, branch_id)
SELECT uuidv7(), person.id, profile.id, branch.id
FROM (VALUES
    ('eparedes', 'administrador', NULL),
    ('bluna', 'administrador', NULL),
    ('rbenavides', 'gerente', 'Centro'),
    ('rbenavides', 'gerente', 'Miraflores'),
    ('rbenavides', 'gerente', 'San Isidro'),
    ('atorres', 'supervisor', 'Miraflores'),
    ('jramos', 'comprador', 'Miraflores'),
    ('jramos', 'comprador', 'San Isidro'),
    ('hsalas', 'jefe de tienda', 'San Isidro'),
    ('pleon', 'jefe de tienda', 'Centro'),
    ('scampos', 'contador', 'Centro'),
    ('scampos', 'contador', 'Miraflores'),
    ('scampos', 'contador', 'San Isidro'),
    ('mhuaman', 'vendedor', 'Centro')
) AS assignment (username, profile_key, branch_name)
JOIN identity.app_user AS person ON person.username = assignment.username
JOIN identity.profile ON profile.name_key = assignment.profile_key
LEFT JOIN identity.branch ON branch.name = assignment.branch_name;
