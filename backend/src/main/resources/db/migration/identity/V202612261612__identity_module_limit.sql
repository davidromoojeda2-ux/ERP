-- Límites que se fijan en cada módulo contratado (specs/007 FR-010, specs/008 RF-LIC-01-E14).
-- Como v_permission: lo retirado o no contratado no sale de aquí.
CREATE VIEW identity.v_module_limit AS
SELECT app_module.code AS module_code, declared.limit_type
FROM identity.app_module
CROSS JOIN LATERAL unnest(app_module.limits) AS declared (limit_type)
WHERE app_module.retired_at IS NULL AND app_module.available;
