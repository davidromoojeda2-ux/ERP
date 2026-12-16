-- Tablas técnicas (ADR-009, specs/007 research R9). Las columnas son las que piden las librerías.

-- Eventos por entregar, de Spring Modulith 2.2. Se borran al completarse
CREATE TABLE platform.event_publication (
    id                     uuid PRIMARY KEY,
    listener_id            text        NOT NULL,
    event_type             text        NOT NULL,
    serialized_event       text        NOT NULL,
    publication_date       timestamptz NOT NULL,
    completion_date        timestamptz,
    status                 text,
    completion_attempts    int,
    last_resubmission_date timestamptz
);
CREATE INDEX event_publication_serialized_event_hash_idx ON platform.event_publication USING hash (serialized_event);
CREATE INDEX event_publication_by_completion_date_idx ON platform.event_publication (completion_date);

-- Bloqueos de ShedLock 7: cada trabajo corre en una sola réplica. Guarda la hora en UTC, sin zona
CREATE TABLE platform.shedlock (
    name       varchar(64) PRIMARY KEY,
    lock_until timestamp    NOT NULL,
    locked_at  timestamp    NOT NULL,
    locked_by  varchar(255) NOT NULL
);
