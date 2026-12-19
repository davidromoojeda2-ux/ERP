package com.techstore.identity.application;

import com.techstore.identity.api.SessionValidity;
import com.techstore.identity.application.port.out.UserLogins;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Comprueba que la sesión no sea anterior al último corte de sesiones de la persona (T034, research R14). */
@Service
class SessionValidityService implements SessionValidity {

    private final UserLogins users;

    SessionValidityService(UserLogins users) {
        this.users = users;
    }

    @Override
    public boolean isValid(UUID keycloakSub, Instant loginAt) {
        return users.findByKeycloakSub(keycloakSub)
                .map(UserLogins.LoginState::sessionsValidFrom)
                .map(cutoff -> loginAt != null && !loginAt.isBefore(cutoff))
                .orElse(true);
    }
}
