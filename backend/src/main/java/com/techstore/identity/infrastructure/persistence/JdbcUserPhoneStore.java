package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedBranch;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedProfile;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.UserPhoneStore;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcUserPhoneStore implements UserPhoneStore {

    private static final long ACCESS_LOCK_KEY = 190_001L;

    private final JdbcClient db;

    JdbcUserPhoneStore(JdbcClient db) {
        this.db = db;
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

    @Override
    public UserSummary clearPhoneAndCloseSessions(UUID userId, UUID actorId, Instant now) {
        db.sql("select pg_advisory_xact_lock(?)").param(ACCESS_LOCK_KEY).query().singleRow();
        Timestamp ts = Timestamp.from(now);
        db.sql("""
                        update identity.app_user
                        set phone_connected_at = null,
                            sessions_valid_from = ?,
                            updated_by = ?,
                            updated_at = ?,
                            version = version + 1
                        where id = ?
                        """).param(ts).param(actorId).param(ts).param(userId).update();

        return loadSummary(userId);
    }

    private UserSummary loadSummary(UUID userId) {
        var row = db.sql("""
                        select id, display_name, username, email, status, last_login_at, version,
                               exists (select 1 from identity.v_user_access a where a.user_id = app_user.id and a.sensitive)
                                   as needs_phone
                        from identity.app_user
                        where id = ?
                        """)
                .param(userId)
                .query((rs, n) -> {
                    Timestamp lastLogin = rs.getTimestamp("last_login_at");
                    return new RawUser(
                            rs.getObject("id", UUID.class),
                            rs.getString("display_name"),
                            rs.getString("username"),
                            rs.getString("email"),
                            rs.getString("status"),
                            lastLogin == null ? null : lastLogin.toInstant(),
                            rs.getLong("version"),
                            rs.getBoolean("needs_phone"));
                })
                .single();

        List<AssignedProfile> profiles = loadProfiles(userId);
        List<MenuModule> modules = loadModules(userId);
        return new UserSummary(
                row.id(),
                row.displayName(),
                row.username(),
                row.email(),
                row.apiStatus(),
                false,
                row.lastLoginAt(),
                row.version(),
                profiles,
                modules);
    }

    private List<AssignedProfile> loadProfiles(UUID userId) {
        Map<UUID, ProfileAccumulator> map = new LinkedHashMap<>();
        db.sql("""
                        select p.id as profile_id, p.name, p.status, up.branch_id, b.name as branch_name
                        from identity.user_profile up
                        join identity.profile p on p.id = up.profile_id
                        left join identity.branch b on b.id = up.branch_id
                        where up.user_id = ?
                        order by p.name, b.name
                        """)
                .param(userId)
                .query((rs, n) -> {
                    UUID profileId = rs.getObject("profile_id", UUID.class);
                    ProfileAccumulator acc = map.computeIfAbsent(
                            profileId,
                            id -> new ProfileAccumulator(
                                    id, safeGet(rs, "name"), "ACTIVO".equals(safeGet(rs, "status"))));
                    UUID branchId = rs.getObject("branch_id", UUID.class);
                    if (branchId == null) {
                        acc.allBranches = true;
                    } else {
                        acc.branches.add(new AssignedBranch(branchId, rs.getString("branch_name")));
                    }
                    return null;
                })
                .list();

        return map.values().stream()
                .map(a -> new AssignedProfile(a.id, a.name, a.active, a.allBranches, List.copyOf(a.branches)))
                .toList();
    }

    private List<MenuModule> loadModules(UUID userId) {
        return db.sql("""
                        select distinct m.code, m.name, m.menu_group, m.menu_order
                        from identity.v_user_access v
                        join identity.permission p on p.code = v.permission_code
                        join identity.app_module m on m.code = p.module_code
                        where v.user_id = ? and p.action = 'VIEW' and m.retired_at is null
                        order by m.menu_order
                        """)
                .param(userId)
                .query((rs, n) ->
                        new MenuModule(rs.getString("code"), rs.getString("name"), rs.getString("menu_group")))
                .list();
    }

    private static String safeGet(java.sql.ResultSet rs, String col) {
        try {
            return rs.getString(col);
        } catch (java.sql.SQLException e) {
            throw new IllegalStateException(e);
        }
    }

    private record RawUser(
            UUID id,
            String displayName,
            String username,
            String email,
            String status,
            Instant lastLoginAt,
            long version,
            boolean needsPhone) {

        /** Acaba de quedar sin celular: si tiene accesos delicados, le falta conectar uno. */
        String apiStatus() {
            if ("INACTIVO".equals(status)) {
                return "INACTIVE";
            }
            return needsPhone ? "PHONE_PENDING" : "ACTIVE";
        }
    }

    private static final class ProfileAccumulator {
        final UUID id;
        final String name;
        final boolean active;
        boolean allBranches;
        final List<AssignedBranch> branches = new ArrayList<>();

        ProfileAccumulator(UUID id, String name, boolean active) {
            this.id = id;
            this.name = name;
            this.active = active;
        }
    }
}
