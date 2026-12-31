package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import org.springframework.security.access.prepost.PreAuthorize;

/** Apagar el código, si sus accesos no lo obligan (specs/009, FR-022, CU-08-E40 y E41). */
public interface DisconnectMyPhoneUseCase {

    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_EDIT + "')")
    void execute(String code);
}
