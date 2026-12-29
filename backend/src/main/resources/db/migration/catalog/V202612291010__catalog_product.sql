-- Productos, variantes y fotos (specs/004, data-model.md).
CREATE TABLE catalog.product (
    id              uuid PRIMARY KEY,
    name            varchar(120) NOT NULL CHECK (btrim(name) <> ''),
    name_key        text         NOT NULL GENERATED ALWAYS AS (catalog.fn_search_key(name)) STORED,
    brand_id        uuid         NOT NULL REFERENCES catalog.brand (id),
    category_id     uuid         NOT NULL REFERENCES catalog.category (id),
    tracking_mode   varchar(10)  NOT NULL CHECK (tracking_mode IN ('NONE', 'SERIAL', 'IMEI', 'DUAL_IMEI')),
    tax_affectation varchar(10)  NOT NULL CHECK (tax_affectation IN ('GRAVADO', 'EXONERADO', 'INAFECTO')),
    status          varchar(10)  NOT NULL CHECK (status IN ('ACTIVO', 'INACTIVO')),
    used_at         timestamptz,
    deleted_at      timestamptz,
    deleted_by      uuid,
    deleted_by_name varchar(120),
    creation_key    uuid         NOT NULL,
    creation_hash   char(64)     NOT NULL,
    created_by      uuid,
    created_by_name varchar(120) NOT NULL,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_by      uuid,
    updated_by_name varchar(120) NOT NULL,
    updated_at      timestamptz  NOT NULL DEFAULT now(),
    version         bigint       NOT NULL DEFAULT 0,
    CONSTRAINT product_creation_key UNIQUE (creation_key),
    -- Solo se elimina lo inactivo que nunca se usó (RN-27)
    CONSTRAINT product_deleted_check CHECK (deleted_at IS NULL OR (status = 'INACTIVO' AND used_at IS NULL)),
    CONSTRAINT product_deleted_by_check CHECK ((deleted_at IS NULL) = (deleted_by_name IS NULL))
);
CREATE INDEX product_name_key_idx ON catalog.product (name_key) WHERE deleted_at IS NULL;
CREATE INDEX product_category_id_idx ON catalog.product (category_id);
CREATE INDEX product_brand_id_idx ON catalog.product (brand_id);

-- Lo que se vende y se cuenta: su id es el variant_id de los demás módulos
CREATE TABLE catalog.variant (
    id              uuid PRIMARY KEY,
    product_id      uuid         NOT NULL REFERENCES catalog.product (id),
    combination_key text         NOT NULL,
    label           varchar(130) NOT NULL,
    sku             varchar(40)  NOT NULL CHECK (sku ~ '^[A-Za-z0-9._/-]+$'),
    barcode         char(13) CHECK (barcode ~ '^[0-9]{13}$'),
    active          boolean      NOT NULL DEFAULT true,
    position        smallint     NOT NULL,
    search_text     text         NOT NULL DEFAULT '',
    CONSTRAINT variant_barcode_key UNIQUE (barcode),
    CONSTRAINT variant_combination_key UNIQUE (product_id, combination_key)
);
-- También cuentan los códigos de los productos eliminados (FR-007)
CREATE UNIQUE INDEX variant_sku_key ON catalog.variant (upper(sku));
CREATE INDEX variant_search_text_idx ON catalog.variant USING gin (search_text platform.gin_trgm_ops);

CREATE TABLE catalog.variant_value (
    variant_id   uuid NOT NULL REFERENCES catalog.variant (id),
    attribute_id uuid NOT NULL,
    value_id     uuid NOT NULL,
    PRIMARY KEY (variant_id, attribute_id),
    CONSTRAINT variant_value_value_fkey FOREIGN KEY (attribute_id, value_id)
        REFERENCES catalog.attribute_value (attribute_id, id)
);

-- Sin producto mientras no se guarda; a las 24 h se borra
CREATE TABLE catalog.product_photo (
    id               uuid PRIMARY KEY,
    product_id       uuid REFERENCES catalog.product (id),
    position         smallint CHECK (position BETWEEN 1 AND 8),
    object_key       varchar(200) NOT NULL UNIQUE,
    content_type     varchar(20)  NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    size_bytes       int          NOT NULL CHECK (size_bytes BETWEEN 1 AND 5242880),
    uploaded_by      uuid,
    uploaded_by_name varchar(120) NOT NULL,
    uploaded_at      timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT product_photo_position_key UNIQUE (product_id, position) DEFERRABLE INITIALLY IMMEDIATE,
    CONSTRAINT product_photo_linked_check CHECK ((product_id IS NULL) = (position IS NULL))
);
CREATE INDEX product_photo_unlinked_idx ON catalog.product_photo (uploaded_at) WHERE product_id IS NULL;
