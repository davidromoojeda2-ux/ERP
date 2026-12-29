-- Garantías e historial de cambios (specs/004, data-model.md).
CREATE TABLE catalog.warranty_policy (
    id                      uuid PRIMARY KEY,
    scope                   varchar(10)  NOT NULL CHECK (scope IN ('PRODUCT', 'BRAND', 'CATEGORY')),
    target_id               uuid         NOT NULL,
    store_months            smallint     NOT NULL CHECK (store_months BETWEEN 0 AND 24),
    manufacturer_months     smallint     NOT NULL CHECK (manufacturer_months BETWEEN 0 AND 60),
    extend_on_repair        boolean      NOT NULL,
    expiring_threshold_days smallint     NOT NULL DEFAULT 30 CHECK (expiring_threshold_days BETWEEN 1 AND 90),
    updated_by              uuid,
    updated_by_name         varchar(120) NOT NULL,
    updated_at              timestamptz  NOT NULL DEFAULT now(),
    version                 bigint       NOT NULL DEFAULT 0,
    CONSTRAINT warranty_policy_target_key UNIQUE (scope, target_id)
);

-- Solo se agregan filas. El id es el del evento CatalogChanged
CREATE TABLE catalog.change_log (
    id          uuid PRIMARY KEY,
    entity_type varchar(10)  NOT NULL CHECK (entity_type IN ('PRODUCT', 'BRAND', 'CATEGORY', 'ATTRIBUTE')),
    entity_id   uuid         NOT NULL,
    kind        varchar(10)  NOT NULL CHECK (kind IN
        ('CREATED', 'DATA', 'VARIANTS', 'PHOTOS', 'STATUS', 'WARRANTY', 'DELETED', 'RESTORED')),
    changes     jsonb        NOT NULL CHECK (jsonb_typeof(changes) = 'array'),
    reason      varchar(300),
    actor_id    uuid,
    actor_name  varchar(120) NOT NULL,
    at          timestamptz  NOT NULL
);
CREATE INDEX change_log_entity_idx ON catalog.change_log (entity_type, entity_id, at DESC);
