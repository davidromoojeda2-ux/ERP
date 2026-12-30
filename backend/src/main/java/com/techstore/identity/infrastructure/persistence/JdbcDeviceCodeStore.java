package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.ListDeviceOwnersUseCase.DeviceOwner;
import com.techstore.identity.application.port.out.DeviceCodeStore;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.identity.domain.device.DeviceAssignment;
import com.techstore.identity.domain.device.DeviceCode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcDeviceCodeStore implements DeviceCodeStore {

    /** Personas activas con un perfil activo en esa sucursal o en todas. */
    private static final String OWNERS = """
            select u.id, u.display_name
            from identity.app_user u
            where u.status = 'ACTIVO'
              and exists (
                  select 1 from identity.user_profile up
                  join identity.profile p on p.id = up.profile_id and p.status = 'ACTIVO'
                  where up.user_id = u.id and (up.branch_id = :branch or up.branch_id is null))
            """;

    private static final String CODE = """
            select c.id, c.branch_id, b.name as branch_name, c.use, c.name, c.assigned_user_id, c.created_by,
                   c.created_at, c.expires_at, c.used_at, c.cancelled_at
            from identity.device_code c
            join identity.branch b on b.id = c.branch_id
            """;

    private final JdbcClient db;

    JdbcDeviceCodeStore(JdbcClient db) {
        this.db = db;
    }

    /** {@code no key}: un equipo que se registra ahí mientras tanto no espera por su clave foránea. */
    @Override
    public Optional<Branch> lockBranch(UUID branchId) {
        return db.sql("select id, name, status from identity.branch where id = ? for no key update")
                .param(branchId)
                .query((rs, n) -> new Branch(
                        rs.getObject("id", UUID.class), rs.getString("name"), Status.valueOf(rs.getString("status"))))
                .optional();
    }

    @Override
    public Optional<DeviceOwner> findOwner(UUID userId, UUID branchId) {
        return db.sql(OWNERS + " and u.id = :user")
                .param("branch", branchId)
                .param("user", userId)
                .query((rs, n) -> owner(rs))
                .optional();
    }

    @Override
    public List<DeviceOwner> owners(UUID branchId, String text, int max) {
        return db.sql(OWNERS + """
                         and (cast(:pattern as text) is null or {name} like :pattern escape '\\')
                        order by {name}, u.id
                        limit :max
                        """.replace("{name}", UserSearch.NAME_ONLY_KEY))
                .param("branch", branchId)
                .param("pattern", text == null ? null : "%" + UserSearch.escape(text) + "%")
                .param("max", max)
                .query((rs, n) -> owner(rs))
                .list();
    }

    @Override
    public Optional<DeviceCode> cancelOpen(UUID branchId, String nameKey, UUID by, Instant now) {
        return db.sql("""
                        update identity.device_code c
                        set cancelled_at = :now, cancelled_by = :by
                        from identity.branch b
                        where b.id = c.branch_id and c.branch_id = :branch and c.name_key = :name
                          and c.used_at is null and c.cancelled_at is null
                        returning c.id, c.branch_id, b.name as branch_name, c.use, c.name, c.assigned_user_id,
                                  c.created_by, c.created_at, c.expires_at, c.used_at,
                                  cast(null as timestamptz) as cancelled_at
                        """)
                .param("now", Timestamp.from(now))
                .param("by", by)
                .param("branch", branchId)
                .param("name", nameKey)
                .query((rs, n) -> code(rs))
                .optional();
    }

    @Override
    public void insert(DeviceCode code, byte[] seal) {
        DeviceAssignment assignment = code.assignment();
        db.sql("""
                        insert into identity.device_code
                            (id, branch_id, use, name, name_key, assigned_user_id, code_hash, created_by, created_at,
                             expires_at)
                        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """)
                .param(code.id())
                .param(assignment.branchId())
                .param(assignment.use().name())
                .param(assignment.name().value())
                .param(assignment.name().key())
                .param(assignment.ownerId())
                .param(seal)
                .param(code.createdBy())
                .param(Timestamp.from(code.createdAt()))
                .param(Timestamp.from(code.expiresAt()))
                .update();
    }

    @Override
    public Optional<DeviceCode> lock(UUID codeId) {
        return db.sql(CODE + "where c.id = ? for update of c")
                .param(codeId)
                .query((rs, n) -> code(rs))
                .optional();
    }

    @Override
    public Optional<DeviceCode> lockBySeal(byte[] seal) {
        return db.sql(CODE + """
                        where c.code_hash = ? and c.used_at is null and c.cancelled_at is null and b.status = 'ACTIVO'
                        for update of c
                        """).param(seal).query((rs, n) -> code(rs)).optional();
    }

    @Override
    public void cancel(UUID codeId, UUID by, Instant now) {
        db.sql("update identity.device_code set cancelled_at = ?, cancelled_by = ? where id = ?")
                .param(Timestamp.from(now))
                .param(by)
                .param(codeId)
                .update();
    }

    @Override
    public void markUsed(UUID codeId, Instant now) {
        db.sql("update identity.device_code set used_at = ? where id = ?")
                .param(Timestamp.from(now))
                .param(codeId)
                .update();
    }

    private static DeviceOwner owner(ResultSet rs) throws SQLException {
        return new DeviceOwner(rs.getObject("id", UUID.class), rs.getString("display_name"));
    }

    private static DeviceCode code(ResultSet rs) throws SQLException {
        return new DeviceCode(
                rs.getObject("id", UUID.class),
                DeviceColumns.assignment(rs),
                rs.getObject("created_by", UUID.class),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("expires_at").toInstant(),
                UserSummaries.instant(rs.getTimestamp("used_at")),
                UserSummaries.instant(rs.getTimestamp("cancelled_at")));
    }
}
