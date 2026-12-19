package com.techstore.identity.application;

import com.techstore.identity.api.LoginFacts;
import com.techstore.identity.api.RegisterLogin;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.application.port.out.UserLogins.LoginState;
import com.techstore.shared.error.BusinessException;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.Optional;
import org.springframework.stereotype.Service;

/**
 * Registra cada ingreso y determina si fue con código del celular, incluida la excepción del primer enlace en Keycloak
 * (T033, research R10 y R16). No abre transacción para consultar al proveedor (R11).
 */
@Service
class RegisterLoginService implements RegisterLogin {

    private static final Duration FIRST_LOGIN_WINDOW = Duration.ofMinutes(30);

    private final UserLogins users;
    private final AccountProvider accounts;

    RegisterLoginService(UserLogins users, AccountProvider accounts) {
        this.users = users;
        this.accounts = accounts;
    }

    @Override
    public boolean register(LoginFacts facts) {
        Optional<LoginState> found = users.findByKeycloakSub(facts.keycloakSub());
        if (found.isEmpty()) {
            return false;
        }
        Instant authTime = facts.authTime();
        if (authTime == null) {
            return facts.otpInToken();
        }
        LoginState state = found.get();
        boolean newLogin = state.lastLoginAt() == null || authTime.isAfter(state.lastLoginAt());

        Instant connectedAt = state.phoneConnectedAt();
        // Sin código, la fecha guardada puede ser de un celular que ya no está: se pregunta otra vez
        if ((facts.checkProvider() || newLogin) && (connectedAt == null || !facts.otpInToken())) {
            connectedAt = safePhoneConnectedAt(facts);
        }
        if (newLogin || !Objects.equals(connectedAt, state.phoneConnectedAt())) {
            users.recordLogin(state.id(), authTime, connectedAt);
        }
        return facts.otpInToken() || isFirstConnectionLogin(connectedAt, authTime);
    }

    private Instant safePhoneConnectedAt(LoginFacts facts) {
        try {
            return accounts.phoneConnectedAt(facts.keycloakSub()).orElse(null);
        } catch (BusinessException unavailable) {
            // Un fallo de Keycloak nunca abre un acceso delicado (SC-007)
            return null;
        }
    }

    private static boolean isFirstConnectionLogin(Instant connectedAt, Instant authTime) {
        if (connectedAt == null) {
            return false;
        }
        // auth_time en JWT tiene precisión de segundos; createdDate de Keycloak viene en milisegundos
        Instant connectedSec = connectedAt.truncatedTo(ChronoUnit.SECONDS);
        return !connectedSec.isAfter(authTime.plusSeconds(1))
                && !connectedAt.isBefore(authTime.minus(FIRST_LOGIN_WINDOW));
    }
}
