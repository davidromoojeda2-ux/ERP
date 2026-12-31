package com.techstore.identity.domain;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * Usuario del ERP. La contraseña la guarda Keycloak.
 *
 * @param phoneConnected si tiene un celular que da códigos
 * @param codeOffAt cuándo apagó el código por última vez, o {@code null} si nunca
 */
public record AppUser(UUID id, String displayName, Status status, boolean phoneConnected, Instant codeOffAt) {

    /** Quien no está en el ERP o está desactivado recibe la misma respuesta (FR-009). */
    public static AppUser requireActive(Optional<AppUser> user) {
        return user.filter(AppUser::isActive)
                .orElseThrow(() -> new BusinessException(ErrorKind.FORBIDDEN, "NO_ACCESS"));
    }

    /**
     * Si haber entrado con código a esa hora todavía cuenta: tiene celular y no lo apagó después. El que conecte luego no
     * respalda ese ingreso (specs/009, R23).
     */
    public boolean codeStillCounts(Instant loginAt) {
        return phoneConnected && (codeOffAt == null || loginAt != null && loginAt.isAfter(codeOffAt));
    }

    public boolean isActive() {
        return status == Status.ACTIVO;
    }
}
