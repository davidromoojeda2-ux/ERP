-- Usuarios y sucursales (specs/005, data-model.md). La contraseña la guarda Keycloak.
CREATE SCHEMA IF NOT EXISTS identity;

CREATE TABLE identity.app_user (
    id           uuid PRIMARY KEY,
    keycloak_sub uuid         NOT NULL UNIQUE,
    display_name varchar(120) NOT NULL CHECK (btrim(display_name) <> ''),
    status       varchar(10)  NOT NULL CHECK (status IN ('ACTIVO', 'INACTIVO')),
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_at   timestamptz  NOT NULL DEFAULT now(),
    version      bigint       NOT NULL DEFAULT 0
);

CREATE TABLE identity.branch (
    id         uuid PRIMARY KEY,
    name       varchar(80) NOT NULL CHECK (btrim(name) <> ''),
    status     varchar(10) NOT NULL CHECK (status IN ('ACTIVO', 'INACTIVO')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    version    bigint      NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX branch_name_key ON identity.branch (lower(name));

-- La reemplaza user_profile en el Sprint 3
CREATE TABLE identity.user_branch (
    user_id     uuid        NOT NULL REFERENCES identity.app_user (id),
    branch_id   uuid        NOT NULL REFERENCES identity.branch (id),
    assigned_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, branch_id)
);
CREATE INDEX user_branch_branch_id_idx ON identity.user_branch (branch_id);
