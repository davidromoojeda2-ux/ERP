package com.techstore.identity.api;

import java.util.Set;
import java.util.UUID;

/** Qué puede hacer un usuario activo y en qué sucursales (docs/02 §3.2). */
public record AuthorizationContext(UUID userId, Set<UUID> branchIds, Set<String> permissions) {

    public AuthorizationContext {
        branchIds = Set.copyOf(branchIds);
        permissions = Set.copyOf(permissions);
    }

    public boolean allows(String permission) {
        return permissions.contains(permission);
    }
}
