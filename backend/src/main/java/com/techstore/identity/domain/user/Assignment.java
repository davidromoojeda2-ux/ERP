package com.techstore.identity.domain.user;

import java.util.Set;
import java.util.UUID;

/**
 * Un perfil con las sucursales donde vale, tal como lo pide la pantalla (FR-017).
 *
 * @param allBranches solo con el perfil Administrador: vale también en las que se abran después (FR-018)
 */
public record Assignment(UUID profileId, boolean allBranches, Set<UUID> branchIds) {

    public Assignment {
        branchIds = branchIds == null ? Set.of() : Set.copyOf(branchIds);
    }
}
