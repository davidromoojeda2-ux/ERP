package com.techstore.audit.infrastructure.persistence;

import com.techstore.audit.application.port.out.AuditTrail;
import com.techstore.audit.domain.AuditEntry;
import com.techstore.audit.domain.AuditEntry.AuditActor;
import com.techstore.audit.domain.AuditEntry.AuditTarget;
import com.techstore.audit.domain.AuditEntry.Outcome;
import com.techstore.audit.domain.ChainHead;
import com.techstore.audit.domain.SealedEntry;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcAuditTrail implements AuditTrail {

    private static final RowMapper<ChainHead> HEAD =
            (rs, row) -> new ChainHead(rs.getLong("seq"), rs.getString("hash"), rs.getString("seal"));

    private final JdbcClient db;

    JdbcAuditTrail(JdbcClient db) {
        this.db = db;
    }

    @Override
    public ChainHead lockHead() {
        return db.sql("select seq, hash, seal from audit.audit_head for update")
                .query(HEAD)
                .single();
    }

    @Override
    public ChainHead head() {
        return db.sql("select seq, hash, seal from audit.audit_head")
                .query(HEAD)
                .single();
    }

    @Override
    public boolean contains(UUID eventId) {
        return db.sql("select exists (select 1 from audit.audit_entry where event_id = :event)")
                .param("event", eventId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public void append(SealedEntry sealed, ChainHead newHead) {
        AuditEntry entry = sealed.entry();
        db.sql("""
                insert into audit.audit_entry (seq, event_id, at, actor_id, actor_name, channel, client, action,
                    entity_type, entity_id, entity_label, outcome, detail, reason, key_id, prev_hash, hash)
                values (:seq, :event, :at, :actorId, :actorName, :channel, :client, :action,
                    :entityType, :entityId, :entityLabel, :outcome, :detail, :reason, :keyId, :previousHash, :hash)
                """)
                .param("seq", sealed.seq())
                .param("event", entry.eventId())
                .param("at", entry.at().atOffset(ZoneOffset.UTC))
                .param("actorId", entry.actor().id())
                .param("actorName", entry.actor().name())
                .param("channel", entry.actor().channel())
                .param("client", entry.actor().client())
                .param("action", entry.action())
                .param("entityType", entry.target().type())
                .param("entityId", entry.target().id())
                .param("entityLabel", entry.target().label())
                .param("outcome", entry.outcome().name())
                .param("detail", entry.detail())
                .param("reason", entry.reason())
                .param("keyId", sealed.keyId())
                .param("previousHash", sealed.previousHash())
                .param("hash", sealed.hash())
                .update();
        db.sql("update audit.audit_head set seq = :seq, hash = :hash, seal = :seal")
                .param("seq", newHead.seq())
                .param("hash", newHead.hash())
                .param("seal", newHead.seal())
                .update();
    }

    @Override
    public List<SealedEntry> after(long seq, int limit) {
        return db.sql("select * from audit.audit_entry where seq > :seq order by seq limit :limit")
                .param("seq", seq)
                .param("limit", limit)
                .query((rs, row) -> sealedEntry(rs))
                .list();
    }

    private static SealedEntry sealedEntry(ResultSet rs) throws SQLException {
        AuditEntry entry = new AuditEntry(
                rs.getObject("event_id", UUID.class),
                rs.getObject("at", OffsetDateTime.class).toInstant(),
                new AuditActor(
                        rs.getObject("actor_id", UUID.class),
                        rs.getString("actor_name"),
                        rs.getString("channel"),
                        rs.getString("client")),
                rs.getString("action"),
                new AuditTarget(
                        rs.getString("entity_type"),
                        rs.getObject("entity_id", UUID.class),
                        rs.getString("entity_label")),
                Outcome.valueOf(rs.getString("outcome")),
                rs.getString("detail"),
                rs.getString("reason"));
        return new SealedEntry(
                rs.getLong("seq"), entry, rs.getInt("key_id"), rs.getString("prev_hash"), rs.getString("hash"));
    }
}
