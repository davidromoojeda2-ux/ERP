package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.CodeCheckCount;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcCodeChecks implements CodeCheckCount {

    private final JdbcClient db;

    JdbcCodeChecks(JdbcClient db) {
        this.db = db;
    }

    /** Una sola sentencia: dos comprobaciones a la vez nunca pasan con el mismo turno. */
    @Override
    public Optional<Instant> add(UUID userId, int max, Instant now, Instant oldest) {
        int added = db.sql("""
                        insert into identity.code_check as mine (user_id, checks, window_started_at)
                        values (:user, 1, :now)
                        on conflict (user_id) do update
                        set checks = case when mine.window_started_at <= :oldest then 1 else mine.checks + 1 end,
                            window_started_at = case when mine.window_started_at <= :oldest
                                then excluded.window_started_at else mine.window_started_at end
                        where mine.window_started_at <= :oldest or mine.checks < :max
                        """)
                .param("user", userId)
                .param("now", Timestamp.from(now))
                .param("oldest", Timestamp.from(oldest))
                .param("max", max)
                .update();
        if (added > 0) {
            return Optional.empty();
        }
        return Optional.of(db.sql("select window_started_at from identity.code_check where user_id = ?")
                .param(userId)
                .query(Timestamp.class)
                .single()
                .toInstant());
    }
}
