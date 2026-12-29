-- Quién tiene asignado algún acceso delicado, aunque hoy no abra nada: perfil apagado, módulo no contratado, sucursal
-- cerrada o persona de baja. Decide quién maneja su cuenta (CU-19 FR-028). Si solo contara lo vigente, alguien podría
-- quedarse con la cuenta antes de que ese acceso vuelva. Lo que la persona puede hacer hoy sigue en v_user_access.
CREATE VIEW identity.v_sensitive_person AS
SELECT DISTINCT granted.user_id
FROM (
    SELECT user_profile.user_id, profile_permission.permission_code
    FROM identity.user_profile
    JOIN identity.profile_permission ON profile_permission.profile_id = user_profile.profile_id
    UNION ALL
    SELECT user_id, permission_code
    FROM identity.profile_delegation
) AS granted
JOIN identity.permission ON permission.code = granted.permission_code
WHERE permission.sensitive AND permission.retired_at IS NULL;
