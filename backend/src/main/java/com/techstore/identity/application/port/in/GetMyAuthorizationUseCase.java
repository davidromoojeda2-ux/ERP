package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import org.springframework.security.access.prepost.PreAuthorize;

/** Lo que puede hacer ahora quien pregunta: con esto la web arma el menú y los botones (FR-002). */
public interface GetMyAuthorizationUseCase {

    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_VIEW + "')")
    MyAuthorization execute();
}
