package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import java.net.URI;
import org.springframework.security.access.prepost.PreAuthorize;

/** Dónde escribir la contraseña nueva: el ERP nunca la recibe (specs/009, FR-020, CU-08-E35). */
public interface StartMyPasswordChangeUseCase {

    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_EDIT + "')")
    URI execute();
}
