-- Importar productos desde un archivo (specs/004, data-model.md). Se borra a los 7 días.
CREATE TABLE catalog.product_import (
    id              uuid PRIMARY KEY,
    file_name       varchar(200) NOT NULL,
    status          varchar(10)  NOT NULL CHECK (status IN ('REVISADA', 'IMPORTADA')),
    total_rows      int          NOT NULL CHECK (total_rows BETWEEN 0 AND 5000),
    new_rows        int          NOT NULL CHECK (new_rows >= 0),
    update_rows     int          NOT NULL CHECK (update_rows >= 0),
    rejected_rows   int          NOT NULL CHECK (rejected_rows >= 0),
    imported_rows   int CHECK (imported_rows >= 0),
    prices_loaded   boolean      NOT NULL,
    created_by      uuid         NOT NULL,
    created_by_name varchar(120) NOT NULL,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    confirmed_at    timestamptz,
    CONSTRAINT product_import_rows_check CHECK (total_rows = new_rows + update_rows + rejected_rows),
    CONSTRAINT product_import_confirmed_check CHECK (
        (status = 'IMPORTADA') = (confirmed_at IS NOT NULL) AND (status = 'IMPORTADA') = (imported_rows IS NOT NULL))
);
CREATE INDEX product_import_created_at_idx ON catalog.product_import (created_at);

CREATE TABLE catalog.product_import_row (
    import_id     uuid        NOT NULL REFERENCES catalog.product_import (id) ON DELETE CASCADE,
    row_number    int         NOT NULL CHECK (row_number > 0),
    product_label varchar(260),
    kind          varchar(10) NOT NULL CHECK (kind IN ('NUEVA', 'ACTUALIZA', 'RECHAZADA', 'IMPORTADA')),
    data          jsonb       NOT NULL,
    error_code    varchar(40),
    error_text    varchar(300),
    PRIMARY KEY (import_id, row_number),
    CONSTRAINT product_import_row_error_check CHECK (
        (error_code IS NULL) = (error_text IS NULL) AND (kind <> 'RECHAZADA' OR error_code IS NOT NULL))
);
