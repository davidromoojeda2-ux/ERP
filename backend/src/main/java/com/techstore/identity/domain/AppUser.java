package com.techstore.identity.domain;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Optional;
import java.util.UUID;

/**
 * Usuario del ERP. La contraseña la guarda Keycloak.
 *
 * @param phoneConnected si tiene un celular que da códigos: sin él, haber entrado con uno ya no cuenta (specs/009, R23)
 */
public record AppUser(UUID id, String displayName, Status status, boolean phoneConnected) {

    /** Quien no está en el ERP o está desactivado recibe la misma respuesta (FR-009). */
    public static AppUser requireActive(Optional<AppUser> user) {
        return user.filter(AppUser::isActive)
                .orElseThrow(() -> new BusinessException(ErrorKind.FORBIDDEN, "NO_ACCESS"));
    }

    public boolean isActive() {
        return status == Status.ACTIVO;
    }
}
