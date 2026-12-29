-- Listas, precios y tipo de cambio (specs/004, data-model.md). variant_id es de catalog, sin clave foránea (ADR-009).
CREATE SCHEMA IF NOT EXISTS pricing;

CREATE TABLE pricing.price_list (
    code            varchar(10) PRIMARY KEY CHECK (code IN ('PUBLICO', 'MAYORISTA', 'WEB')),
    currency        char(3)      NOT NULL CHECK (currency IN ('PEN', 'USD')),
    tax_included    boolean      NOT NULL,
    version         bigint       NOT NULL DEFAULT 0,
    -- Sube en cada guardado de precios de la lista (research R7)
    revision        bigint       NOT NULL DEFAULT 0,
    updated_by      uuid,
    updated_by_name varchar(120) NOT NULL,
    updated_at      timestamptz  NOT NULL DEFAULT now()
);
INSERT INTO pricing.price_list (code, currency, tax_included, updated_by_name)
VALUES ('PUBLICO', 'PEN', true, 'Sistema'),
       ('MAYORISTA', 'USD', false, 'Sistema'),
       ('WEB', 'PEN', true, 'Sistema');

CREATE TABLE pricing.price (
    variant_id      uuid           NOT NULL,
    list_code       varchar(10)    NOT NULL REFERENCES pricing.price_list (code),
    amount          numeric(12, 2) NOT NULL CHECK (amount > 0),
    revision        bigint         NOT NULL,
    updated_by      uuid,
    updated_by_name varchar(120)   NOT NULL,
    updated_at      timestamptz    NOT NULL DEFAULT now(),
    PRIMARY KEY (variant_id, list_code)
);
CREATE INDEX price_list_code_revision_idx ON pricing.price (list_code, revision);

-- Soles por un dólar, por día de Lima
CREATE TABLE pricing.exchange_rate (
    day             date PRIMARY KEY,
    rate            numeric(5, 3) NOT NULL CHECK (rate BETWEEN 1.000 AND 9.999),
    updated_by      uuid,
    updated_by_name varchar(120)  NOT NULL,
    updated_at      timestamptz   NOT NULL DEFAULT now(),
    version         bigint        NOT NULL DEFAULT 0
);

-- Cada guardado; solo se agregan filas. En PRICES el id es la Idempotency-Key. detail dice qué lista o qué día cambió
CREATE TABLE pricing.price_change_set (
    id            uuid PRIMARY KEY,
    kind          varchar(14)  NOT NULL CHECK (kind IN ('PRICES', 'LIST', 'EXCHANGE_RATE')),
    request_hash  char(64),
    detail        jsonb,
    changed_count int          NOT NULL CHECK (changed_count >= 0),
    reason        varchar(300),
    actor_id      uuid,
    actor_name    varchar(120) NOT NULL,
    at            timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT price_change_set_detail_check CHECK (CASE kind
        WHEN 'PRICES' THEN detail IS NULL
        WHEN 'LIST' THEN detail ->> 'listCode' IS NOT NULL
        ELSE detail ->> 'day' IS NOT NULL
    END)
);

CREATE TABLE pricing.price_change (
    change_set_id uuid           NOT NULL REFERENCES pricing.price_change_set (id),
    variant_id    uuid           NOT NULL,
    list_code     varchar(10)    NOT NULL REFERENCES pricing.price_list (code),
    before        numeric(12, 2),
    after         numeric(12, 2) NOT NULL CHECK (after > 0),
    currency      char(3)        NOT NULL CHECK (currency IN ('PEN', 'USD')),
    tax_included  boolean        NOT NULL,
    PRIMARY KEY (change_set_id, variant_id, list_code)
);
CREATE INDEX price_change_variant_id_idx ON pricing.price_change (variant_id, change_set_id);
