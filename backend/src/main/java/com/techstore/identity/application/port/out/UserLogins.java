package com.techstore.identity.application.port.out;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Estado de ingreso y corte de sesiones de una persona en PostgreSQL (research R10, R14 y R16). */
public interface UserLogins {

    record LoginState(UUID id, Instant phoneConnectedAt, Instant lastLoginAt, Instant sessionsValidFrom) {}

    Optional<LoginState> findByKeycloakSub(UUID keycloakSub);

    void recordLogin(UUID userId, Instant lastLoginAt, Instant phoneConnectedAt);

    /** Desde ahora solo valen los ingresos posteriores a {@code at}. */
    void closeSessions(UUID userId, Instant at);
}
