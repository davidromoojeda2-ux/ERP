-- Equipos de la app: código de registro, equipo y lo que demuestra cada solicitud (specs/009, data-model.md).
-- Las columnas «quién lo hizo» van sin clave foránea, como en el resto de identity.

-- Permiso para registrar un equipo. El código no se guarda: solo su HMAC
CREATE TABLE identity.device_code (
    id               uuid PRIMARY KEY,
    branch_id        uuid        NOT NULL REFERENCES identity.branch (id),
    use              varchar(10) NOT NULL CHECK (use IN ('CAJA', 'DEPOSITO', 'CELULAR')),
    name             varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    name_key         varchar(60) NOT NULL,
    assigned_user_id uuid REFERENCES identity.app_user (id),
    code_hash        bytea       NOT NULL CONSTRAINT device_code_hash_check CHECK (octet_length(code_hash) = 32),
    created_by       uuid        NOT NULL,
    created_at       timestamptz NOT NULL,
    expires_at       timestamptz NOT NULL,
    used_at          timestamptz,
    cancelled_at     timestamptz,
    cancelled_by     uuid,
    CONSTRAINT device_code_owner_check CHECK ((use = 'CELULAR') = (assigned_user_id IS NOT NULL)),
    CONSTRAINT device_code_expiry_check CHECK (expires_at > created_at),
    CONSTRAINT device_code_cancel_check CHECK (num_nonnulls(cancelled_at, cancelled_by) IN (0, 2)),
    CONSTRAINT device_code_end_check CHECK (used_at IS NULL OR cancelled_at IS NULL)
);
-- El vencimiento no cuenta aquí: generar otro anula el anterior, también si ya venció
CREATE UNIQUE INDEX device_code_name_key ON identity.device_code (branch_id, name_key)
    WHERE used_at IS NULL AND cancelled_at IS NULL;
CREATE UNIQUE INDEX device_code_code_hash_key ON identity.device_code (code_hash)
    WHERE used_at IS NULL AND cancelled_at IS NULL;

-- El equipo hereda el id de su código. Nunca se borra (RN-27)
CREATE TABLE identity.device (
    id               uuid PRIMARY KEY,
    branch_id        uuid        NOT NULL REFERENCES identity.branch (id),
    use              varchar(10) NOT NULL CHECK (use IN ('CAJA', 'DEPOSITO', 'CELULAR')),
    name             varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    name_key         varchar(60) NOT NULL,
    assigned_user_id uuid REFERENCES identity.app_user (id),
    model            varchar(80) NOT NULL,
    public_key       bytea       NOT NULL CHECK (octet_length(public_key) = 91),
    key_id           varchar(43) NOT NULL CHECK (key_id ~ '^[A-Za-z0-9_-]{43}$'),
    status           varchar(12) NOT NULL CHECK (status IN ('POR_APROBAR', 'ACTIVO', 'RECHAZADO', 'QUITADO')),
    created_by       uuid        NOT NULL,
    code_created_at  timestamptz NOT NULL,
    registered_at    timestamptz NOT NULL,
    decided_by       uuid,
    decided_at       timestamptz,
    removed_by       uuid,
    removed_at       timestamptz,
    removal_reason   varchar(300),
    last_seen_at     timestamptz,
    CONSTRAINT device_key_id_key UNIQUE (key_id),
    CONSTRAINT device_owner_check CHECK ((use = 'CELULAR') = (assigned_user_id IS NOT NULL)),
    CONSTRAINT device_decision_check CHECK (
        num_nonnulls(decided_by, decided_at) = CASE status WHEN 'POR_APROBAR' THEN 0 ELSE 2 END),
    CONSTRAINT device_removal_check CHECK (
        num_nonnulls(removed_by, removed_at, removal_reason) = CASE status WHEN 'QUITADO' THEN 3 ELSE 0 END
        AND btrim(removal_reason) <> '')
);
-- Un equipo rechazado o quitado libera su nombre
CREATE UNIQUE INDEX device_name_key ON identity.device (branch_id, name_key)
    WHERE status IN ('POR_APROBAR', 'ACTIVO');
CREATE INDEX device_status_name_key_idx ON identity.device (status, name_key);

-- Números de un solo uso ya vistos: impide repetir una solicitud. Se borran a los 11 minutos.
-- Por huella y sin FK: quien usa un código todavía no es un equipo
CREATE TABLE identity.device_request (
    key_id      varchar(43) NOT NULL CHECK (key_id ~ '^[A-Za-z0-9_-]{43}$'),
    nonce       bytea       NOT NULL CHECK (octet_length(nonce) = 16),
    received_at timestamptz NOT NULL,
    PRIMARY KEY (key_id, nonce)
);
CREATE INDEX device_request_received_at_idx ON identity.device_request (received_at);

-- En qué equipo nació cada sesión de Keycloak: solo vale ahí. Se borra a las 24 horas
CREATE TABLE identity.device_session (
    session_id varchar(64) PRIMARY KEY,
    device_id  uuid        NOT NULL REFERENCES identity.device (id),
    user_id    uuid        NOT NULL REFERENCES identity.app_user (id),
    started_at timestamptz NOT NULL
);

-- Freno a los códigos incorrectos: por equipo (huella de su clave) o «*» para todos
CREATE TABLE identity.device_code_attempt (
    source            varchar(43) PRIMARY KEY,
    failures          int         NOT NULL CHECK (failures >= 0),
    window_started_at timestamptz NOT NULL,
    blocked_until     timestamptz
);
