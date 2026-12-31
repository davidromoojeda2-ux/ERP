package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.domain.account.AccountChangeResult;
import com.techstore.identity.domain.account.PhoneChange;
import com.techstore.identity.domain.account.SessionCutoff;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcAccountChanges implements AccountChanges {

    /** Si el corte vigente es de ese cambio o posterior y no conserva ninguna sesión, se cierran todas en Keycloak. */
    private static final String PENDING = """
            select c.event_id, u.keycloak_sub, c.credentials_to_remove,
                   c.result = 'PHONE_DISCARDED' and u.sessions_valid_from >= c.occurred_at
                       and u.kept_session_id is null as closes_all
            from identity.account_change c
            join identity.app_user u on u.id = c.user_id
            where c.applied_at is null
            """;

    private final JdbcClient db;

    JdbcAccountChanges(JdbcClient db) {
        this.db = db;
    }

    @Override
    public Set<UUID> decided(Collection<UUID> eventIds) {
        return db
                .sql("select event_id from identity.account_change where event_id = any(cast(? as uuid[]))")
                .param(texts(eventIds))
                .query(UUID.class)
                .list()
                .stream()
                .collect(Collectors.toUnmodifiableSet());
    }

    @Override
    public Optional<Person> lock(UUID keycloakSub) {
        return db.sql("""
                        select id, display_name, sessions_valid_from, kept_session_id
                        from identity.app_user where keycloak_sub = ? for update
                        """)
                .param(keycloakSub)
                .query((rs, n) -> new Person(
                        rs.getObject("id", UUID.class),
                        rs.getString("display_name"),
                        new SessionCutoff(
                                UserSummaries.instant(rs.getTimestamp("sessions_valid_from")),
                                rs.getString("kept_session_id"))))
                .optional();
    }

    @Override
    public boolean save(
            CredentialChange change,
            UUID userId,
            AccountChangeResult result,
            List<UUID> phonesToRemove,
            Instant appliedAt) {
        return db.sql("""
                        insert into identity.account_change (event_id, user_id, kind, occurred_at, session_id, result,
                            credentials_to_remove, applied_at)
                        values (:event, :user, :kind, :at, :session, :result, cast(:phones as uuid[]), :applied)
                        on conflict (event_id) do nothing
                        """)
                        .param("event", change.eventId())
                        .param("user", userId)
                        .param("kind", change.kind().name())
                        .param("at", Timestamp.from(change.occurredAt()))
                        .param("session", change.sessionId())
                        .param("result", result.name())
                        .param("phones", texts(phonesToRemove))
                        .param("applied", timestamp(appliedAt))
                        .update()
                > 0;
    }

    @Override
    public List<Pending> pending() {
        return db.sql(PENDING + " order by c.occurred_at")
                .query((rs, n) -> pending(rs))
                .list();
    }

    @Override
    public List<Pending> pending(UUID keycloakSub) {
        return db.sql(PENDING + " and u.keycloak_sub = ? order by c.occurred_at")
                .param(keycloakSub)
                .query((rs, n) -> pending(rs))
                .list();
    }

    @Override
    public void markApplied(UUID eventId, Instant now) {
        db.sql("update identity.account_change set applied_at = ? where event_id = ? and applied_at is null")
                .param(Timestamp.from(now))
                .param(eventId)
                .update();
    }

    @Override
    public List<AccountChangeResult> since(UUID userId, Instant from) {
        return db.sql("""
                        select result from identity.account_change
                        where user_id = ? and occurred_at >= ? order by occurred_at
                        """).param(userId).param(Timestamp.from(from)).query(String.class).list().stream()
                .map(AccountChangeResult::valueOf)
                .toList();
    }

    @Override
    public boolean connectedPhone(UUID userId, String sessionId) {
        return sessionId != null
                && db.sql("""
                        select session_id from identity.account_change
                        where user_id = ? and result in ('PHONE_CONNECTED', 'PHONE_CHANGED')
                        order by occurred_at desc limit 1
                        """)
                        .param(userId)
                        .query((rs, n) -> sessionId.equals(rs.getString(1)))
                        .optional()
                        .orElse(false);
    }

    @Override
    public void saveCutoff(UUID userId, SessionCutoff cutoff) {
        db.sql("update identity.app_user set sessions_valid_from = ?, kept_session_id = ? where id = ?")
                .param(timestamp(cutoff.from()))
                .param(cutoff.keptSession())
                .param(userId)
                .update();
    }

    @Override
    public void savePhone(UUID userId, Instant connectedAt) {
        db.sql("update identity.app_user set phone_connected_at = ? where id = ?")
                .param(timestamp(connectedAt))
                .param(userId)
                .update();
    }

    @Override
    public void turnOffCode(UUID userId, Instant now) {
        db.sql("update identity.app_user set phone_connected_at = null, code_off_at = ? where id = ?")
                .param(Timestamp.from(now))
                .param(userId)
                .update();
    }

    @Override
    public Optional<PhoneChange> permit(UUID userId) {
        return db.sql("select session_id, granted_at, expires_at from identity.phone_change where user_id = ?")
                .param(userId)
                .query((rs, n) -> new PhoneChange(
                        rs.getString("session_id"),
                        rs.getTimestamp("granted_at").toInstant(),
                        rs.getTimestamp("expires_at").toInstant()))
                .optional();
    }

    @Override
    public void grant(UUID userId, PhoneChange permit) {
        db.sql("""
                        insert into identity.phone_change (user_id, session_id, granted_at, expires_at)
                        values (?, ?, ?, ?)
                        on conflict (user_id) do update set session_id = excluded.session_id,
                            granted_at = excluded.granted_at, expires_at = excluded.expires_at
                        """)
                .param(userId)
                .param(permit.sessionId())
                .param(Timestamp.from(permit.grantedAt()))
                .param(Timestamp.from(permit.expiresAt()))
                .update();
    }

    @Override
    public void forgetPermit(UUID userId) {
        db.sql("delete from identity.phone_change where user_id = ?")
                .param(userId)
                .update();
    }

    private static Pending pending(ResultSet rs) throws SQLException {
        return new Pending(
                rs.getObject("event_id", UUID.class),
                rs.getObject("keycloak_sub", UUID.class),
                List.of((UUID[]) rs.getArray("credentials_to_remove").getArray()),
                rs.getBoolean("closes_all"));
    }

    private static String[] texts(Collection<UUID> ids) {
        return ids.stream().map(UUID::toString).toArray(String[]::new);
    }

    private static Timestamp timestamp(Instant at) {
        return at == null ? null : Timestamp.from(at);
    }
}
