package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.DeviceView.Step;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.domain.device.Device;
import com.techstore.identity.domain.device.DeviceAssignment;
import com.techstore.identity.domain.device.DeviceKey;
import com.techstore.identity.domain.device.DeviceStatus;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcDeviceStore implements DeviceStore {

    private static final String DEVICE = """
            select d.id, d.branch_id, b.name as branch_name, d.use, d.name, d.assigned_user_id, d.model, d.public_key,
                   d.status, d.created_by, d.code_created_at, d.registered_at, d.decided_by, d.decided_at, d.removed_at,
                   d.removal_reason, d.last_seen_at, owner.display_name as owner_name,
                   creator.display_name as created_by_name, decider.display_name as decided_by_name,
                   remover.display_name as removed_by_name
            from identity.device d
            join identity.branch b on b.id = d.branch_id
            left join identity.app_user owner on owner.id = d.assigned_user_id
            left join identity.app_user creator on creator.id = d.created_by
            left join identity.app_user decider on decider.id = d.decided_by
            left join identity.app_user remover on remover.id = d.removed_by
            """;

    private final JdbcClient db;

    JdbcDeviceStore(JdbcClient db) {
        this.db = db;
    }

    @Override
    public Optional<StoredDevice> findByKeyId(String keyId) {
        return db.sql(DEVICE + "where d.key_id = ?")
                .param(keyId)
                .query((rs, n) -> stored(rs))
                .optional();
    }

    @Override
    public Optional<StoredDevice> find(UUID deviceId) {
        return db.sql(DEVICE + "where d.id = ?")
                .param(deviceId)
                .query((rs, n) -> stored(rs))
                .optional();
    }

    @Override
    public List<StoredDevice> page(Collection<UUID> branchIds, int page, int size) {
        return db.sql(DEVICE + """
                        where d.branch_id = any(cast(? as uuid[]))
                        order by case d.status when 'POR_APROBAR' then 0 when 'ACTIVO' then 1 else 2 end,
                                 d.name_key, d.id
                        limit ? offset ?
                        """)
                .param(JdbcUserAccountStore.strings(branchIds))
                .param(size)
                .param((long) page * size)
                .query((rs, n) -> stored(rs))
                .list();
    }

    @Override
    public int count(Collection<UUID> branchIds) {
        return db.sql("select count(*) from identity.device where branch_id = any(cast(? as uuid[]))")
                .param(JdbcUserAccountStore.strings(branchIds))
                .query(Integer.class)
                .single();
    }

    @Override
    public boolean isNameTaken(UUID branchId, String nameKey) {
        return db.sql("""
                        select exists (select 1 from identity.device
                                       where branch_id = ? and name_key = ? and status in ('POR_APROBAR', 'ACTIVO'))
                        """).param(branchId).param(nameKey).query(Boolean.class).single();
    }

    /** Registrarse ya es comunicarse. */
    @Override
    public void insert(Device device) {
        DeviceAssignment assignment = device.assignment();
        Timestamp registeredAt = Timestamp.from(device.registeredAt());
        db.sql("""
                        insert into identity.device
                            (id, branch_id, use, name, name_key, assigned_user_id, model, public_key, key_id, status,
                             created_by, code_created_at, registered_at, last_seen_at)
                        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """)
                .param(device.id())
                .param(assignment.branchId())
                .param(assignment.use().name())
                .param(assignment.name().value())
                .param(assignment.name().key())
                .param(assignment.ownerId())
                .param(device.model())
                .param(device.key().encoded())
                .param(device.key().id())
                .param(device.status().name())
                .param(device.createdBy())
                .param(Timestamp.from(device.codeCreatedAt()))
                .param(registeredAt)
                .param(registeredAt)
                .update();
    }

    @Override
    public boolean saveDecision(Device decided) {
        return db.sql("""
                        update identity.device set status = ?, decided_by = ?, decided_at = ?
                        where id = ? and status = 'POR_APROBAR'
                        """)
                        .param(decided.status().name())
                        .param(decided.decidedBy())
                        .param(Timestamp.from(decided.decidedAt()))
                        .param(decided.id())
                        .update()
                == 1;
    }

    @Override
    public void markSeen(UUID deviceId, Instant now) {
        db.sql("update identity.device set last_seen_at = ? where id = ?")
                .param(Timestamp.from(now))
                .param(deviceId)
                .update();
    }

    private static StoredDevice stored(ResultSet rs) throws SQLException {
        Device device = new Device(
                rs.getObject("id", UUID.class),
                DeviceColumns.assignment(rs),
                rs.getString("model"),
                DeviceKey.of(rs.getBytes("public_key")),
                DeviceStatus.valueOf(rs.getString("status")),
                rs.getObject("created_by", UUID.class),
                rs.getTimestamp("code_created_at").toInstant(),
                rs.getTimestamp("registered_at").toInstant(),
                rs.getObject("decided_by", UUID.class),
                UserSummaries.instant(rs.getTimestamp("decided_at")));
        Timestamp removedAt = rs.getTimestamp("removed_at");
        return new StoredDevice(
                device,
                UserSummaries.instant(rs.getTimestamp("last_seen_at")),
                rs.getString("owner_name"),
                rs.getString("created_by_name"),
                rs.getString("decided_by_name"),
                removedAt == null ? null : new Step(rs.getString("removed_by_name"), removedAt.toInstant()),
                rs.getString("removal_reason"));
    }
}
