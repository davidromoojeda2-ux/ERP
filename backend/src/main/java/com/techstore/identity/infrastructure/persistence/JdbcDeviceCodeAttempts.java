package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.DeviceCodeAttempts;
import com.techstore.identity.domain.device.CodeBrake;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcDeviceCodeAttempts implements DeviceCodeAttempts {

    private final JdbcClient db;

    JdbcDeviceCodeAttempts(JdbcClient db) {
        this.db = db;
    }

    @Override
    public Optional<CodeBrake> find(String source) {
        return db.sql("""
                        select failures, window_started_at, blocked_until
                        from identity.device_code_attempt where source = ?
                        """).param(source).query((rs, n) -> brake(rs)).optional();
    }

    /** Escribir el mismo valor bloquea la fila, también si dos la crean a la vez. */
    @Override
    public CodeBrake lock(String source, Instant now) {
        CodeBrake first = CodeBrake.start(now);
        return db.sql("""
                        insert into identity.device_code_attempt (source, failures, window_started_at) values (?, ?, ?)
                        on conflict (source) do update set source = excluded.source
                        returning failures, window_started_at, blocked_until
                        """)
                .param(source)
                .param(first.failures())
                .param(Timestamp.from(first.windowStartedAt()))
                .query((rs, n) -> brake(rs))
                .single();
    }

    @Override
    public void save(String source, CodeBrake brake) {
        db.sql("""
                        update identity.device_code_attempt
                        set failures = :failures, window_started_at = :started, blocked_until = :until
                        where source = :source
                        """)
                .param("failures", brake.failures())
                .param("started", Timestamp.from(brake.windowStartedAt()))
                .param("until", brake.blockedUntil() == null ? null : Timestamp.from(brake.blockedUntil()))
                .param("source", source)
                .update();
    }

    @Override
    public void forget(String source) {
        db.sql("delete from identity.device_code_attempt where source = ?")
                .param(source)
                .update();
    }

    private static CodeBrake brake(ResultSet rs) throws SQLException {
        return new CodeBrake(
                rs.getInt("failures"),
                rs.getTimestamp("window_started_at").toInstant(),
                UserSummaries.instant(rs.getTimestamp("blocked_until")));
    }
}
