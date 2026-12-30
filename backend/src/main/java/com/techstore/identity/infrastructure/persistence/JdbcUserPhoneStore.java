package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.UserPhoneStore;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcUserPhoneStore implements UserPhoneStore {

    private final JdbcClient db;
    private final UserSummaries summaries;
    private final SessionCuts cuts;

    JdbcUserPhoneStore(JdbcClient db, UserSummaries summaries, SessionCuts cuts) {
        this.db = db;
        this.summaries = summaries;
        this.cuts = cuts;
    }

    @Override
    public Optional<UserTarget> findById(UUID userId) {
        return db.sql("""
                        select id, keycloak_sub, display_name, phone_connected_at
                        from identity.app_user
                        where id = ?
                        """)
                .param(userId)
                .query((rs, row) -> {
                    Timestamp connected = rs.getTimestamp("phone_connected_at");
                    return new UserTarget(
                            rs.getObject("id", UUID.class),
                            rs.getObject("keycloak_sub", UUID.class),
                            rs.getString("display_name"),
                            connected == null ? null : connected.toInstant());
                })
                .optional();
    }

    /** Quien llama ya tiene el turno de {@code AccessLock} (research R6). */
    @Override
    public UserSummary clearPhoneAndCloseSessions(UUID userId, UUID actorId, Instant now) {
        Timestamp ts = Timestamp.from(now);
        db.sql("""
                        update identity.app_user
                        set phone_connected_at = null,
                            updated_by = ?,
                            updated_at = ?,
                            version = version + 1
                        where id = ?
                        """).param(actorId).param(ts).param(userId).update();
        cuts.cut(userId, now);

        return summaries.of(userId);
    }
}
