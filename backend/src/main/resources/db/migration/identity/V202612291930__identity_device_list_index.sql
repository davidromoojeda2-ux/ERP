-- La lista de equipos se pide por las sucursales de quien mira (specs/009, CU-08-E10).
DROP INDEX identity.device_status_name_key_idx;
CREATE INDEX device_branch_status_name_key_idx ON identity.device (branch_id, status, name_key);
