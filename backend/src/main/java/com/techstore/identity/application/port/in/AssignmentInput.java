package com.techstore.identity.application.port.in;

import java.util.Set;
import java.util.UUID;

/**
 * Un perfil con sus sucursales, como lo envía la pantalla.
 *
 * @param allBranches solo con el perfil Administrador (FR-018)
 */
public record AssignmentInput(UUID profileId, boolean allBranches, Set<UUID> branchIds) {

    public AssignmentInput {
        branchIds = branchIds == null ? Set.of() : Set.copyOf(branchIds);
    }
}
