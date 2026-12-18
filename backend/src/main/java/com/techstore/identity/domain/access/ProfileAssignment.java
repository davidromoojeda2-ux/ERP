package com.techstore.identity.domain.access;

import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Un perfil dado a una persona.
 *
 * @param profileCode solo lo tienen los perfiles iniciales; el nombre se puede cambiar y no decide nada
 * @param branchId dónde vale, o {@code null} si es el del Administrador
 */
public record ProfileAssignment(
        String profileCode, Status profileStatus, UUID branchId, Set<GrantedPermission> permissions, Limits limits) {

    private static final String ADMINISTRATOR = "ADMIN";

    public ProfileAssignment {
        permissions = Set.copyOf(permissions);
    }

    boolean isActive() {
        return profileStatus == Status.ACTIVO;
    }

    boolean isAdministrator() {
        return isActive() && ADMINISTRATOR.equals(profileCode);
    }

    /** El Administrador trabaja en todas, también en las que se abran después (FR-018). */
    boolean appliesTo(Branch branch) {
        return isAdministrator() || isActive() && branch.id().equals(branchId);
    }

    Grants grants(boolean strongLogin) {
        return new Grants(
                permissions.stream()
                        .filter(permission -> strongLogin || !permission.sensitive())
                        .map(GrantedPermission::code)
                        .collect(Collectors.toSet()),
                limits);
    }
}
