package com.techstore.catalog.infrastructure.persistence;

import com.techstore.catalog.api.events.CatalogChanged;
import com.techstore.catalog.application.port.out.ChangeLogStore;
import java.time.ZoneOffset;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;

/** Usa su propio formato: el de la API puede cambiar, y este texto queda guardado. */
@Repository
class JdbcChangeLogStore implements ChangeLogStore {

    private static final JsonMapper JSON = new JsonMapper();

    private final JdbcClient db;

    JdbcChangeLogStore(JdbcClient db) {
        this.db = db;
    }

    @Override
    public void append(CatalogChanged change) {
        db.sql("""
                        insert into catalog.change_log
                            (id, entity_type, entity_id, kind, changes, reason, actor_id, actor_name, at)
                        values (?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?)
                        """)
                .param(change.eventId())
                .param(change.entityType().name())
                .param(change.entityId())
                .param(change.kind().name())
                .param(JSON.writeValueAsString(change.changes()))
                .param(change.reason())
                .param(change.actor().userId())
                .param(change.actor().name())
                .param(change.occurredAt().atOffset(ZoneOffset.UTC))
                .update();
    }
}
