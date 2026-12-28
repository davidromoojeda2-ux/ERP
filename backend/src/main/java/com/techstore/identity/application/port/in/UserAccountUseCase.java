package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Cuidar la cuenta de una persona: contraseña, bloqueo, sesiones, baja y vuelta (FR-020, FR-021, FR-023). */
public interface UserAccountUseCase {

    /** @param reason obligatorio */
    record DeactivateUserCommand(UUID userId, long expectedVersion, String reason) {}

    /** La contraseña temporal, que se muestra una sola vez y nunca se registra. */
    record NewPassword(UserSummary user, String temporaryPassword, Instant expiresAt) {

        @Override
        public String toString() {
            return "NewPassword[user=" + user.id() + ", temporaryPassword=oculta]";
        }
    }

    /** La anterior deja de servir y se cierran sus sesiones (CU-19-E40). */
    @PreAuthorize("hasPermission(null, 'user:edit')")
    NewPassword givePassword(UUID userId);

    /** Puede entrar en ese momento; si no estaba bloqueada, no cambia nada (CU-19-E39). */
    @PreAuthorize("hasPermission(null, 'user:edit')")
    UserSummary unlock(UUID userId);

    /** En la web y en la app (CU-19-E41). */
    @PreAuthorize("hasPermission(null, 'user:revoke_sessions')")
    UserSummary closeSessions(UUID userId);

    /** Cierra sus sesiones, impide el ingreso y conserva el historial (CU-19-E42). */
    @PreAuthorize("hasPermission(null, 'user:deactivate')")
    UserSummary deactivate(DeactivateUserCommand command);

    /** Vuelve con los perfiles que siguen activos y una contraseña temporal nueva (CU-19-E43). */
    @PreAuthorize("hasPermission(null, 'user:deactivate')")
    NewPassword reactivate(UUID userId, long expectedVersion);
}
