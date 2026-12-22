package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedBranch;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedProfile;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Ficha de una persona: datos, estado, perfiles con sus sucursales y módulos (FR-019). */
@Component
class UserSummaries {

    /** Tiene accesos delicados y todavía no conecta su celular. */
    static final String PHONE_PENDING = """
            (u.phone_connected_at is null
             and exists (select 1 from identity.v_user_access a where a.user_id = u.id and a.sensitive))
            """;

    private final JdbcClient db;

    UserSummaries(JdbcClient db) {
        this.db = db;
    }

    UserSummary of(UUID userId) {
        RawUser row = db.sql("""
                        select u.id, u.display_name, u.username, u.email, u.status, u.last_login_at, u.version,
                               u.phone_connected_at is not null as phone_connected,
                        """ + PHONE_PENDING + """
                                   as phone_pending
                        from identity.app_user u
                        where u.id = ?
                        """)
                .param(userId)
                .query((rs, n) -> new RawUser(
                        rs.getObject("id", UUID.class),
                        rs.getString("display_name"),
                        rs.getString("username"),
                        rs.getString("email"),
                        status(rs.getString("status"), rs.getBoolean("phone_pending")),
                        instant(rs.getTimestamp("last_login_at")),
                        rs.getLong("version"),
                        rs.getBoolean("phone_connected")))
                .single();
        return new UserSummary(
                row.id(),
                row.displayName(),
                row.username(),
                row.email(),
                row.status(),
                row.phoneConnected(),
                row.lastLoginAt(),
                row.version(),
                profiles(List.of(userId)).getOrDefault(userId, List.of()),
                modules(userId));
    }

    /** Estado del contrato sin el bloqueo, que lo sabe Keycloak (research R15). */
    static String status(String stored, boolean phonePending) {
        if ("INACTIVO".equals(stored)) {
            return "INACTIVE";
        }
        return phonePending ? "PHONE_PENDING" : "ACTIVE";
    }

    /** Perfiles de varias personas en una consulta, por nombre de perfil y de sucursal. */
    Map<UUID, List<AssignedProfile>> profiles(Collection<UUID> userIds) {
        Map<UUID, Map<UUID, ProfileAccumulator>> byUser = new LinkedHashMap<>();
        db.sql("""
                        select up.user_id, p.id as profile_id, p.name, p.status, up.branch_id, b.name as branch_name
                        from identity.user_profile up
                        join identity.profile p on p.id = up.profile_id
                        left join identity.branch b on b.id = up.branch_id
                        where up.user_id = any(cast(? as uuid[]))
                        order by p.name_key, b.name
                        """)
                .param(userIds.stream().map(UUID::toString).toArray(String[]::new))
                .query((ResultSet rs) -> {
                    UUID user = rs.getObject("user_id", UUID.class);
                    UUID profileId = rs.getObject("profile_id", UUID.class);
                    ProfileAccumulator profile = byUser.computeIfAbsent(user, id -> new LinkedHashMap<>())
                            .computeIfAbsent(profileId, id -> accumulator(rs, id));
                    UUID branchId = rs.getObject("branch_id", UUID.class);
                    if (branchId == null) {
                        profile.allBranches = true;
                    } else {
                        profile.branches.add(new AssignedBranch(branchId, rs.getString("branch_name")));
                    }
                });
        Map<UUID, List<AssignedProfile>> result = new LinkedHashMap<>();
        byUser.forEach((user, profiles) -> result.put(
                user,
                profiles.values().stream()
                        .map(p -> new AssignedProfile(p.id, p.name, p.active, p.allBranches, p.branches))
                        .toList()));
        return result;
    }

    private List<MenuModule> modules(UUID userId) {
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

    private static ProfileAccumulator accumulator(ResultSet rs, UUID id) {
        try {
            return new ProfileAccumulator(id, rs.getString("name"), "ACTIVO".equals(rs.getString("status")));
        } catch (SQLException failure) {
            throw new IllegalStateException(failure);
        }
    }

    static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }

    private record RawUser(
            UUID id,
            String displayName,
            String username,
            String email,
            String status,
            Instant lastLoginAt,
            long version,
            boolean phoneConnected) {}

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
