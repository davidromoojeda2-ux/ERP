-- Registro de cambios que no se puede alterar (specs/007, data-model.md y research R8). Se conserva al menos 5 años.
CREATE SCHEMA IF NOT EXISTS audit;

CREATE TABLE audit.audit_entry (
    seq          bigint PRIMARY KEY CHECK (seq > 0),
    event_id     uuid         NOT NULL UNIQUE,
    at           timestamptz  NOT NULL,
    actor_id     uuid,
    actor_name   varchar(120) NOT NULL,
    channel      varchar(10)  NOT NULL CHECK (channel IN ('WEB', 'APP', 'SYSTEM')),
    client       varchar(60),
    action       varchar(60)  NOT NULL,
    entity_type  varchar(20),
    entity_id    uuid,
    entity_label varchar(120),
    outcome      varchar(10)  NOT NULL CHECK (outcome IN ('DONE', 'DENIED')),
    detail       text         NOT NULL,
    reason       varchar(300),
    key_id       smallint     NOT NULL,
    prev_hash    char(64)     NOT NULL,
    hash         char(64)     NOT NULL,
    -- Un intento rechazado puede no apuntar a nadie, como abrir una lista sin permiso
    CHECK (outcome = 'DENIED' OR (entity_type IS NOT NULL AND entity_id IS NOT NULL))
);
-- El historial va por la hora del cambio: seq es el orden de llegada y un evento repetido llega tarde
CREATE INDEX audit_entry_entity_type_entity_id_at_seq_idx ON audit.audit_entry (entity_type, entity_id, at DESC, seq DESC);

-- Última entrada. Se bloquea al agregar. Su sello impide ocultar que borraron el final
CREATE TABLE audit.audit_head (
    only_one boolean PRIMARY KEY DEFAULT true CHECK (only_one),
    seq      bigint   NOT NULL CHECK (seq >= 0),
    hash     char(64) NOT NULL,
    seal     char(64),
    CHECK ((seq = 0) = (seal IS NULL))
);
INSERT INTO audit.audit_head (seq, hash) VALUES (0, repeat('0', 64));

CREATE FUNCTION audit.reject_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'El registro de cambios no se puede cambiar ni borrar' USING ERRCODE = 'restrict_violation';
END
$$;

CREATE TRIGGER audit_entry_no_change BEFORE UPDATE OR DELETE ON audit.audit_entry
    FOR EACH ROW EXECUTE FUNCTION audit.reject_change();
CREATE TRIGGER audit_entry_no_truncate BEFORE TRUNCATE ON audit.audit_entry
    FOR EACH STATEMENT EXECUTE FUNCTION audit.reject_change();
CREATE TRIGGER audit_head_no_delete BEFORE DELETE OR TRUNCATE ON audit.audit_head
    FOR EACH STATEMENT EXECUTE FUNCTION audit.reject_change();
