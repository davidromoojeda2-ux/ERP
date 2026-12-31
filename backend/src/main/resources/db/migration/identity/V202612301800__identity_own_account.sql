-- Cambios de la cuenta propia: sesión que se conserva, lo ya aplicado, permiso para conectar un celular y tope de
-- comprobaciones de código (specs/009, data-model.md, historia 5). Nada de esto guarda contraseñas ni códigos.

-- La sesión que sigue valiendo aunque ingresó antes del corte: la que hizo el cambio
ALTER TABLE identity.app_user
    ADD COLUMN kept_session_id varchar(64),
    -- Cuándo apagó el código: los ingresos anteriores ya no cuentan como hechos con él
    ADD COLUMN code_off_at timestamptz,
    ADD CONSTRAINT app_user_kept_session_check CHECK (kept_session_id IS NULL OR sessions_valid_from IS NOT NULL);

-- Un cambio se aplica una sola vez: el identificador es el del aviso de Keycloak
CREATE TABLE identity.account_change (
    event_id              uuid PRIMARY KEY,
    user_id               uuid        NOT NULL REFERENCES identity.app_user (id),
    kind                  varchar(10) NOT NULL CHECK (kind IN ('PASSWORD', 'PHONE')),
    occurred_at           timestamptz NOT NULL,
    session_id            varchar(64),
    result                varchar(16) NOT NULL,
    credentials_to_remove uuid[]      NOT NULL DEFAULT '{}',
    applied_at            timestamptz,
    CONSTRAINT account_change_result_check CHECK (CASE kind
        WHEN 'PASSWORD' THEN result = 'PASSWORD_CHANGED' AND credentials_to_remove = '{}'
        ELSE result IN ('PHONE_CONNECTED', 'PHONE_CHANGED', 'PHONE_DISCARDED') END)
);
CREATE INDEX account_change_user_id_occurred_at_idx ON identity.account_change (user_id, occurred_at);
-- Lo que falta terminar en Keycloak
CREATE INDEX account_change_pending_idx ON identity.account_change (occurred_at) WHERE applied_at IS NULL;

-- Permiso para conectar un celular: uno por persona, y pedir otro lo reemplaza
CREATE TABLE identity.phone_change (
    user_id    uuid PRIMARY KEY REFERENCES identity.app_user (id),
    session_id varchar(64) NOT NULL,
    granted_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    CONSTRAINT phone_change_expiry_check CHECK (expires_at > granted_at)
);

CREATE TABLE identity.code_check (
    user_id           uuid PRIMARY KEY REFERENCES identity.app_user (id),
    checks            smallint    NOT NULL CHECK (checks BETWEEN 1 AND 5),
    window_started_at timestamptz NOT NULL
);
