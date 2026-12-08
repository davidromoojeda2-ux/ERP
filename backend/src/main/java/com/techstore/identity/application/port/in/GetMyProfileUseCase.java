package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import org.springframework.security.access.prepost.PreAuthorize;

/** Datos propios (FR-003, FR-004). No recibe identificadores: todo sale de la sesión. */
public interface GetMyProfileUseCase {

    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_VIEW + "')")
    MyProfile execute();
}
