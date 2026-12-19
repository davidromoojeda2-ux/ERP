package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Lectura y cierre de celular/sesiones de una cuenta en PostgreSQL. */
public interface UserPhoneStore {

    record UserTarget(UUID id, UUID keycloakSub, String displayName, Instant phoneConnectedAt) {}

    Optional<UserTarget> findById(UUID userId);

    UserSummary clearPhoneAndCloseSessions(UUID userId, UUID actorId, Instant now);
}
