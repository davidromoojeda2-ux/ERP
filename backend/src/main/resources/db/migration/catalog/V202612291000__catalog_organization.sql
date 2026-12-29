-- Categorías, atributos y marcas (specs/004, data-model.md).
-- Junto a quien hizo el cambio va su nombre de ese momento; sin id lo hizo el sistema.
CREATE SCHEMA IF NOT EXISTS catalog;

-- Búsqueda por partes de una palabra. Vive en el esquema técnico porque es de toda la base
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA platform;

-- Con lo que se compara y se busca: sin tildes, mayúsculas ni espacios de más (FR-001)
CREATE FUNCTION catalog.fn_search_key(source text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
    SELECT btrim(lower(translate(
        regexp_replace(normalize(source, NFC), '[[:space:]\u00a0\u2000-\u200a\u202f\u3000]+', ' ', 'g'),
        'ÁÀÂÄÃÅÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇáàâäãåéèêëíìîïóòôöõúùûüñç',
        'AAAAAAEEEEIIIIOOOOOUUUUNCaaaaaaeeeeiiiiooooouuuunc')))
$$;

CREATE TABLE catalog.category (
    id                    uuid PRIMARY KEY,
    parent_id             uuid REFERENCES catalog.category (id),
    name                  varchar(60)  NOT NULL CHECK (btrim(name) <> ''),
    name_key              text         NOT NULL GENERATED ALWAYS AS (catalog.fn_search_key(name)) STORED,
    default_tracking_mode varchar(10)  NOT NULL CHECK (default_tracking_mode IN ('NONE', 'SERIAL', 'IMEI', 'DUAL_IMEI')),
    icon_key              varchar(20)  NOT NULL CHECK (icon_key ~ '^[A-Z]+$'),
    updated_by            uuid,
    updated_by_name       varchar(120) NOT NULL,
    updated_at            timestamptz  NOT NULL DEFAULT now(),
    version               bigint       NOT NULL DEFAULT 0,
    CONSTRAINT category_name_key UNIQUE NULLS NOT DISTINCT (parent_id, name_key),
    CONSTRAINT category_parent_check CHECK (parent_id <> id)
);

CREATE TABLE catalog.attribute (
    id       uuid PRIMARY KEY,
    name     varchar(40) NOT NULL CHECK (btrim(name) <> ''),
    name_key text        NOT NULL GENERATED ALWAYS AS (catalog.fn_search_key(name)) STORED,
    CONSTRAINT attribute_name_key UNIQUE (name_key)
);

CREATE TABLE catalog.attribute_value (
    id           uuid PRIMARY KEY,
    attribute_id uuid        NOT NULL REFERENCES catalog.attribute (id),
    name         varchar(40) NOT NULL CHECK (btrim(name) <> ''),
    name_key     text        NOT NULL GENERATED ALWAYS AS (catalog.fn_search_key(name)) STORED,
    position     smallint    NOT NULL,
    CONSTRAINT attribute_value_name_key UNIQUE (attribute_id, name_key),
    -- Para que una variante no tome el valor de otro atributo
    CONSTRAINT attribute_value_attribute_key UNIQUE (attribute_id, id)
);

-- Hasta tres por categoría (FR-003)
CREATE TABLE catalog.category_attribute (
    category_id  uuid     NOT NULL REFERENCES catalog.category (id),
    attribute_id uuid     NOT NULL REFERENCES catalog.attribute (id),
    position     smallint NOT NULL CHECK (position BETWEEN 1 AND 3),
    PRIMARY KEY (category_id, attribute_id),
    CONSTRAINT category_attribute_position_key UNIQUE (category_id, position) DEFERRABLE INITIALLY IMMEDIATE
);

CREATE TABLE catalog.brand (
    id              uuid PRIMARY KEY,
    name            varchar(60)  NOT NULL CHECK (btrim(name) <> ''),
    name_key        text         NOT NULL GENERATED ALWAYS AS (catalog.fn_search_key(name)) STORED,
    active          boolean      NOT NULL DEFAULT true,
    updated_by      uuid,
    updated_by_name varchar(120) NOT NULL,
    updated_at      timestamptz  NOT NULL DEFAULT now(),
    version         bigint       NOT NULL DEFAULT 0,
    CONSTRAINT brand_name_key UNIQUE (name_key)
);
