package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;

/** Al volver de la página de ingreso: aplica lo que cambió y dice qué fue (specs/009, FR-023, CU-08-E35, E38 y E39). */
public interface SettleMyAccountChangesUseCase {

    enum OwnChange {
        PASSWORD_CHANGED,
        PHONE_CONNECTED,
        PHONE_CHANGED,
        PHONE_DISCARDED
    }

    /** Del más antiguo al más nuevo; vacío si canceló. Repetirlo da lo mismo. */
    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_EDIT + "')")
    List<OwnChange> execute();
}
