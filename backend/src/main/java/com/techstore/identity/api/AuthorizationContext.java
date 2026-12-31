package com.techstore.identity.api;

import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Qué puede hacer un usuario activo y en qué sucursales (docs/02 §3.2, specs/007 research R3).
 *
 * @param administrator si tiene ese perfil: no da ningún permiso por sí solo
 * @param branches las abiertas donde tiene un perfil activo
 * @param strongLogin si entró con el código del celular; sin él, los permisos delicados no están aquí (FR-025)
 */
public record AuthorizationContext(
        UUID userId, boolean administrator, Map<UUID, BranchGrants> branches, boolean strongLogin) {

    /** Los tiene todo usuario activo, aunque no tenga perfiles ni sucursales. */
    private static final Set<String> ACTIVE_USER =
            Set.of(IdentityPermissions.SELF_VIEW, IdentityPermissions.SELF_EDIT, IdentityPermissions.SESSION_CLOSE);

    public AuthorizationContext {
        branches = Map.copyOf(branches);
    }

    /** En alguna de sus sucursales. Si los datos son de una, usa {@link #allowsIn} o {@link #branchesWith}. */
    public boolean allows(String permission) {
        return ACTIVE_USER.contains(permission)
                || branches.values().stream()
                        .anyMatch(grants -> grants.permissions().contains(permission));
    }

    public boolean allowsIn(UUID branchId, String permission) {
        BranchGrants grants = branches.get(branchId);
        return grants != null && grants.permissions().contains(permission);
    }

    /** Las sucursales cuyos datos puede ver o cambiar: toda lista filtra por ellas (CU-19-E5). */
    public Set<UUID> branchesWith(String permission) {
        return branches.keySet().stream()
                .filter(branchId -> allowsIn(branchId, permission))
                .collect(Collectors.toUnmodifiableSet());
    }

    public int limit(UUID branchId, LimitType type) {
        BranchGrants grants = branches.get(branchId);
        return grants == null ? 0 : grants.limit(type);
    }
}
