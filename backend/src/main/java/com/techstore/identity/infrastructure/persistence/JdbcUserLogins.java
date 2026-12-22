package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.UserLogins;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcUserLogins implements UserLogins {

    private final JdbcClient db;

    JdbcUserLogins(JdbcClient db) {
        this.db = db;
    }

    @Override
    public Optional<LoginState> findByKeycloakSub(UUID keycloakSub) {
        return db.sql("""
                        select id, phone_connected_at, last_login_at, sessions_valid_from
                        from identity.app_user
                        where keycloak_sub = ?
                        """)
                .param(keycloakSub)
                .query((rs, row) -> new LoginState(
                        rs.getObject("id", UUID.class),
                        instant(rs.getTimestamp("phone_connected_at")),
                        instant(rs.getTimestamp("last_login_at")),
                        instant(rs.getTimestamp("sessions_valid_from"))))
                .optional();
    }

    @Override
    public void recordLogin(UUID userId, Instant lastLoginAt, Instant phoneConnectedAt) {
        db.sql("""
                        update identity.app_user
                        set last_login_at = case
                                when last_login_at is null or ? > last_login_at then ?
                                else last_login_at
                            end,
                            phone_connected_at = ?
                        where id = ?
                        """)
                .param(Timestamp.from(lastLoginAt))
                .param(Timestamp.from(lastLoginAt))
                .param(phoneConnectedAt == null ? null : Timestamp.from(phoneConnectedAt))
                .param(userId)
                .update();
    }

    @Override
    public void closeSessions(UUID userId, Instant at) {
        db.sql("update identity.app_user set sessions_valid_from = ? where id = ?")
                .param(Timestamp.from(at))
                .param(userId)
                .update();
    }

    private static Instant instant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }
}
