-- Usuarios, perfiles y permisos (specs/007, data-model.md). Los módulos y permisos los llena el servidor al arrancar.
-- Las columnas «quién lo hizo» van sin clave foránea: vacías significan «Sistema».

ALTER TABLE identity.app_user
    ADD COLUMN username            varchar(30),
    ADD COLUMN email               varchar(254),
    ADD COLUMN search_key          varchar(160),
    ADD COLUMN phone_connected_at  timestamptz,
    ADD COLUMN last_login_at       timestamptz,
    ADD COLUMN sessions_valid_from timestamptz,
    ADD COLUMN delegation_notice   boolean NOT NULL DEFAULT false,
    ADD COLUMN creation_key        uuid,
    ADD COLUMN creation_hash       char(64),
    ADD COLUMN updated_by          uuid;

-- Usuario provisional: lo corrige la semilla o el siguiente ingreso de la persona (research R19)
UPDATE identity.app_user SET username = 'p-' || right(replace(id::text, '-', ''), 28);
UPDATE identity.app_user
SET search_key = lower(translate(display_name, 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun')) || ' ' || username;

ALTER TABLE identity.app_user
    ALTER COLUMN username SET NOT NULL,
    ALTER COLUMN search_key SET NOT NULL,
    ADD CONSTRAINT app_user_username_key UNIQUE (username),
    ADD CONSTRAINT app_user_username_check CHECK (username ~ '^[a-z0-9.-]{3,30}$'),
    ADD CONSTRAINT app_user_creation_key_key UNIQUE (creation_key),
    ADD CONSTRAINT app_user_creation_check CHECK ((creation_key IS NULL) = (creation_hash IS NULL));

CREATE TABLE identity.app_module (
    code       varchar(40) PRIMARY KEY CHECK (code ~ '^[a-z][a-z_]*$'),
    name       varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    menu_group varchar(60),
    menu_order int         NOT NULL,
    retired_at timestamptz
);

CREATE TABLE identity.permission (
    code               varchar(80) PRIMARY KEY CHECK (code ~ '^[a-z][a-z_]*(:[a-z][a-z_]*)+$'),
    module_code        varchar(40) NOT NULL REFERENCES identity.app_module (code),
    action             varchar(10) NOT NULL
        CHECK (action IN ('VIEW', 'CREATE', 'EDIT', 'DELETE', 'VOID', 'APPROVE', 'EXPORT', 'PRINT', 'OWN')),
    label              varchar(80) NOT NULL CHECK (btrim(label) <> ''),
    position           int         NOT NULL,
    sensitive          boolean     NOT NULL,
    administrator_only boolean     NOT NULL,
    retired_at         timestamptz
);
CREATE INDEX permission_module_code_position_idx ON identity.permission (module_code, position);

CREATE TABLE identity.profile (
    id         uuid PRIMARY KEY,
    code       varchar(20) UNIQUE,
    name       varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    name_key   varchar(60) NOT NULL UNIQUE,
    status     varchar(10) NOT NULL CHECK (status IN ('ACTIVO', 'INACTIVO')),
    created_by uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    version    bigint      NOT NULL DEFAULT 0,
    CONSTRAINT profile_administrator_active_check CHECK (code IS DISTINCT FROM 'ADMIN' OR status = 'ACTIVO')
);

CREATE TABLE identity.profile_permission (
    profile_id      uuid        NOT NULL REFERENCES identity.profile (id),
    permission_code varchar(80) NOT NULL REFERENCES identity.permission (code),
    PRIMARY KEY (profile_id, permission_code)
);
CREATE INDEX profile_permission_permission_code_idx ON identity.profile_permission (permission_code);

-- Sin fila, el límite vale 0
CREATE TABLE identity.profile_limit (
    profile_id uuid        NOT NULL REFERENCES identity.profile (id),
    limit_type varchar(20) NOT NULL
        CHECK (limit_type IN ('DISCOUNT_PCT', 'VOID_AMOUNT', 'RETURN_AMOUNT', 'PO_APPROVAL_AMOUNT')),
    value      int         NOT NULL,
    PRIMARY KEY (profile_id, limit_type),
    CHECK (value BETWEEN 0 AND CASE limit_type WHEN 'DISCOUNT_PCT' THEN 100 ELSE 999999 END)
);

-- Sin sucursal vale en todas: solo con el perfil Administrador (FR-018)
CREATE TABLE identity.user_profile (
    id          uuid PRIMARY KEY,
    user_id     uuid        NOT NULL REFERENCES identity.app_user (id),
    profile_id  uuid        NOT NULL REFERENCES identity.profile (id),
    branch_id   uuid REFERENCES identity.branch (id),
    assigned_by uuid,
    assigned_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE NULLS NOT DISTINCT (user_id, profile_id, branch_id)
);
CREATE INDEX user_profile_profile_id_idx ON identity.user_profile (profile_id);
CREATE INDEX user_profile_branch_id_user_id_idx ON identity.user_profile (branch_id, user_id);

CREATE FUNCTION identity.only_admin_without_branch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.branch_id IS NULL
        AND NOT EXISTS (SELECT 1 FROM identity.profile WHERE id = NEW.profile_id AND code = 'ADMIN') THEN
        RAISE EXCEPTION 'Este perfil necesita una sucursal' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER user_profile_branch BEFORE INSERT OR UPDATE ON identity.user_profile
    FOR EACH ROW EXECUTE FUNCTION identity.only_admin_without_branch();

CREATE TABLE identity.profile_delegation (
    user_id         uuid        NOT NULL REFERENCES identity.app_user (id),
    branch_id       uuid        NOT NULL REFERENCES identity.branch (id),
    permission_code varchar(80) NOT NULL REFERENCES identity.permission (code)
        CHECK (permission_code IN
            ('profile:view', 'profile:create', 'profile:edit', 'profile:deactivate', 'profile:assign')),
    delegated_by    uuid        NOT NULL,
    delegated_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, branch_id, permission_code)
);

-- Solo cuándo vence: la contraseña no se guarda
CREATE TABLE identity.temporary_password (
    user_id    uuid PRIMARY KEY REFERENCES identity.app_user (id),
    issued_at  timestamptz NOT NULL,
    expires_at timestamptz NOT NULL CHECK (expires_at > issued_at)
);

-- Los doce perfiles iniciales con sus límites (docs/02 §3.2)
INSERT INTO identity.profile (id, code, name, name_key, status) VALUES
    (uuidv7(), 'ADMIN', 'Administrador', 'administrador', 'ACTIVO'),
    (uuidv7(), 'GERENTE', 'Gerente', 'gerente', 'ACTIVO'),
    (uuidv7(), 'SUPERVISOR', 'Supervisor', 'supervisor', 'ACTIVO'),
    (uuidv7(), 'CAJERO', 'Cajero', 'cajero', 'ACTIVO'),
    (uuidv7(), 'VENDEDOR', 'Vendedor', 'vendedor', 'ACTIVO'),
    (uuidv7(), 'ALMACENERO', 'Almacenero', 'almacenero', 'ACTIVO'),
    (uuidv7(), 'TECNICO', 'Técnico', 'tecnico', 'ACTIVO'),
    (uuidv7(), 'COMPRADOR', 'Comprador', 'comprador', 'ACTIVO'),
    (uuidv7(), 'CONTADOR', 'Contador', 'contador', 'ACTIVO'),
    (uuidv7(), 'RRHH', 'Recursos humanos', 'recursos humanos', 'ACTIVO'),
    (uuidv7(), 'AUDITOR', 'Auditor', 'auditor', 'ACTIVO'),
    (uuidv7(), 'MARKETING', 'Marketing', 'marketing', 'ACTIVO');

INSERT INTO identity.profile_limit (profile_id, limit_type, value)
SELECT profile.id, factory.limit_type, factory.value
FROM (VALUES
    ('GERENTE', 'DISCOUNT_PCT', 30),
    ('GERENTE', 'VOID_AMOUNT', 20000),
    ('GERENTE', 'RETURN_AMOUNT', 20000),
    ('GERENTE', 'PO_APPROVAL_AMOUNT', 50000),
    ('SUPERVISOR', 'DISCOUNT_PCT', 15),
    ('SUPERVISOR', 'VOID_AMOUNT', 3000),
    ('SUPERVISOR', 'RETURN_AMOUNT', 3000),
    ('CAJERO', 'DISCOUNT_PCT', 5),
    ('COMPRADOR', 'PO_APPROVAL_AMOUNT', 5000)
) AS factory (code, limit_type, value)
JOIN identity.profile ON profile.code = factory.code;

-- Cada quien conserva sus sucursales. Solo hay personas ficticias: reciben Vendedor, que aún no abre ningún módulo
INSERT INTO identity.user_profile (id, user_id, profile_id, branch_id, assigned_at)
SELECT uuidv7(), user_branch.user_id, profile.id, user_branch.branch_id, user_branch.assigned_at
FROM identity.user_branch
CROSS JOIN identity.profile
WHERE profile.code = 'VENDEDOR';

DROP TABLE identity.user_branch;

-- Qué puede cada persona en cada sucursal, por sus perfiles o su designación. Incluye a quien está de baja:
-- sus accesos siguen siendo delicados cuando alguien quiere reactivarla. Quien la use filtra por estado.
CREATE VIEW identity.v_user_access AS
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
JOIN identity.permission ON permission.code = granted.permission_code AND permission.retired_at IS NULL
JOIN identity.branch ON branch.status = 'ACTIVO' AND (granted.branch_id IS NULL OR granted.branch_id = branch.id)
GROUP BY granted.user_id, branch.id, permission.code;
