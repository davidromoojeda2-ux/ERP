-- Lecturas de perfiles y menú (specs/007 US2, specs/008 RF-LIC-01-E14).
-- Como v_permission: lo retirado o no contratado no sale de ninguna.

-- Límites que se fijan en cada módulo.
CREATE VIEW identity.v_module_limit AS
SELECT app_module.code AS module_code, declared.limit_type
FROM identity.app_module
CROSS JOIN LATERAL unnest(app_module.limits) AS declared (limit_type)
WHERE app_module.retired_at IS NULL AND app_module.available;

-- Rige lo mismo que se ve en el perfil: un límite que ningún módulo de hoy fija vale 0 hasta que llegue el suyo.
CREATE OR REPLACE VIEW identity.v_profile_limit AS
SELECT profile_id, limit_type, value
FROM identity.profile_limit
WHERE limit_type IN (SELECT limit_type FROM identity.v_module_limit);

-- Módulo del menú que abre cada permiso. Quien solo da perfiles los da desde Usuarios (research R4).
CREATE VIEW identity.v_menu_opening AS
SELECT held.code AS permission_code, seen.module_code, seen.module_name, seen.menu_group, seen.menu_order
FROM identity.v_permission AS held
JOIN identity.v_permission AS seen
  ON seen.action = 'VIEW'
 AND (seen.code = held.code OR (held.code = 'profile:assign' AND seen.code = 'user:view'));
