package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Crea la cuenta de una persona con su primer perfil y le da una contraseña temporal (FR-015, FR-021, CU-19-E18). */
public interface CreateUserUseCase {

    /**
     * @param idempotencyKey la misma en cada reintento: nunca duplica la cuenta (CU-19-E22)
     * @param email {@code null} o vacío si no tiene
     */
    record CreateUserCommand(
            UUID idempotencyKey, String username, String displayName, String email, AssignmentInput assignment) {}

    /**
     * La cuenta y su contraseña temporal, que no se puede volver a pedir.
     *
     * @param temporaryPassword {@code null} si un intento anterior con la misma clave ya creó la cuenta
     */
    record CreatedUser(UserSummary user, String temporaryPassword, Instant expiresAt) {

        @Override
        public String toString() {
            return "CreatedUser[user=" + user.id() + ", temporaryPassword=oculta]";
        }
    }

    @PreAuthorize("hasPermission(null, 'user:create') and hasPermission(null, 'profile:assign')")
    CreatedUser execute(CreateUserCommand command);
}
