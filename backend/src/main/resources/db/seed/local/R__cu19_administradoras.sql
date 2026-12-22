-- Administradoras ficticias para probar los accesos delicados en local (specs/007, T038).
-- Nunca en staging ni en producción: allí la primera la crea el comando de research R18.
WITH created AS (
    INSERT INTO identity.app_user (id, keycloak_sub, username, display_name, search_key, status) VALUES
        ('01940000-0000-7000-8000-000000000005', '01940000-0000-7000-8000-000000000206', 'elena', 'Elena Paredes', 'elena paredes elena', 'ACTIVO'),
        ('01940000-0000-7000-8000-000000000006', '01940000-0000-7000-8000-000000000207', 'beatriz', 'Beatriz Luna', 'beatriz luna beatriz', 'ACTIVO')
    ON CONFLICT DO NOTHING
    RETURNING id
)
INSERT INTO identity.user_profile (id, user_id, profile_id, branch_id)
SELECT uuidv7(), created.id, profile.id, NULL
FROM created JOIN identity.profile ON profile.code = 'ADMIN';
