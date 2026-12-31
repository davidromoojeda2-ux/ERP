package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.domain.account.SessionCutoff;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcUserLogins implements UserLogins {

    private final JdbcClient db;
    private final SessionCuts cuts;

    JdbcUserLogins(JdbcClient db, SessionCuts cuts) {
        this.db = db;
        this.cuts = cuts;
    }

    @Override
    public Optional<LoginState> findByKeycloakSub(UUID keycloakSub) {
        return db.sql("""
                        select id, phone_connected_at, last_login_at, sessions_valid_from, kept_session_id
                        from identity.app_user
                        where keycloak_sub = ?
                        """)
                .param(keycloakSub)
                .query((rs, row) -> new LoginState(
                        rs.getObject("id", UUID.class),
                        instant(rs.getTimestamp("phone_connected_at")),
                        instant(rs.getTimestamp("last_login_at")),
                        new SessionCutoff(
                                instant(rs.getTimestamp("sessions_valid_from")), rs.getString("kept_session_id"))))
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
        cuts.cut(userId, at);
    }

    private static Instant instant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }
}
