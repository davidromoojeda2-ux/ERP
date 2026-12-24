-- Paquete de cada módulo y si la instalación lo contrató (specs/008, RF-LIC-01 a 03).
-- Lo escribe solo la sincronización del arranque. Los módulos que ya existen son del Básico.

ALTER TABLE identity.app_module
    ADD COLUMN package_code varchar(30) NOT NULL DEFAULT 'BASIC' CHECK (package_code ~ '^[A-Z][A-Z_]*$'),
    ADD COLUMN available    boolean     NOT NULL DEFAULT true,
    ADD COLUMN limits       varchar(20)[] NOT NULL DEFAULT '{}';
-- Los valores por defecto se quedan: sin ellos la versión anterior no arranca si hay que volver a ella
ALTER TABLE identity.app_module ALTER COLUMN available SET DEFAULT false;

-- Único lugar para leer permisos y módulos: lo retirado o no contratado no sale de aquí.
CREATE VIEW identity.v_permission AS
SELECT permission.code, permission.action, permission.label, permission.position, permission.sensitive,
    permission.administrator_only, app_module.code AS module_code, app_module.name AS module_name,
    app_module.menu_group, app_module.menu_order
FROM identity.permission
JOIN identity.app_module ON app_module.code = permission.module_code
WHERE permission.retired_at IS NULL AND app_module.retired_at IS NULL AND app_module.available;

-- Límites en vigor: el de un módulo no contratado se conserva en la tabla y no sale de aquí.
CREATE VIEW identity.v_profile_limit AS
SELECT profile_id, limit_type, value
FROM identity.profile_limit
WHERE NOT EXISTS (
    SELECT 1 FROM identity.app_module
    WHERE profile_limit.limit_type = ANY (app_module.limits) AND NOT app_module.available
);

CREATE OR REPLACE VIEW identity.v_user_access AS
SELECT granted.user_id, branch.id AS branch_id, permission.code AS permission_code, permission.sensitive
FROM (
    SELECT user_profile.user_id, user_profile.branch_id, profile_permission.permission_code
    FROM identity.user_profile
    JOIN identity.profile ON profile.id = user_profile.profile_id AND profile.status = 'ACTIVO'
    JOIN identity.profile_permission ON profile_permission.profile_id = profile.id
    UNION
    SELECT user_id, branch_id, permission_code
    FROM identity.profile_delegation
) AS granted
JOIN identity.v_permission AS permission ON permission.code = granted.permission_code
JOIN identity.branch ON branch.status = 'ACTIVO' AND (granted.branch_id IS NULL OR granted.branch_id = branch.id)
GROUP BY granted.user_id, branch.id, permission.code, permission.sensitive;
