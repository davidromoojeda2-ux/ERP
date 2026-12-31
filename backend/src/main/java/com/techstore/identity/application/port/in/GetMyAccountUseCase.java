package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;

/** Lo que Mi cuenta muestra de quien pregunta (specs/009, FR-019, CU-08-E34 y E41). */
public interface GetMyAccountUseCase {

    /** @param branches nombres de las abiertas; vacío con {@code allBranches} */
    record OwnProfile(String name, boolean allBranches, List<String> branches) {

        public OwnProfile {
            branches = List.copyOf(branches);
        }
    }

    /**
     * @param phoneConnected si su ingreso pide el código del celular
     * @param phoneRequired si sus accesos lo obligan: no puede apagarlo
     */
    record OwnAccount(
            String displayName,
            String username,
            List<OwnProfile> profiles,
            boolean phoneConnected,
            boolean phoneRequired) {

        public OwnAccount {
            profiles = List.copyOf(profiles);
        }
    }

    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_VIEW + "')")
    OwnAccount execute();
}
