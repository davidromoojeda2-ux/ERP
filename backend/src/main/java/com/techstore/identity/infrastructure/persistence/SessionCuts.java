package com.techstore.identity.infrastructure.persistence;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * El cierre de sesiones que no pidió la propia persona, siempre por aquí: no conserva ninguna sesión y anula el permiso
 * para conectar un celular (specs/009, R20 y R22).
 */
@Component
class SessionCuts {

    private final JdbcClient db;

    SessionCuts(JdbcClient db) {
        this.db = db;
    }

    void cut(UUID userId, Instant at) {
        // El borrado va en la misma sentencia: vale también si quien llama no abrió una transacción
        db.sql("""
                        with permit as (delete from identity.phone_change where user_id = :user)
                        update identity.app_user
                        set sessions_valid_from = :at, kept_session_id = null
                        where id = :user
                        """).param("user", userId).param("at", Timestamp.from(at)).update();
    }
}
