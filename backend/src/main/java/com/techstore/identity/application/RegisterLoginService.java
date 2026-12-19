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
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Registra cada ingreso y determina si fue con código del celular, incluida la excepción del primer enlace en Keycloak
 * (T033, research R10 y R16). No abre transacción para consultar al proveedor (R11).
 */
@Service
class RegisterLoginService implements RegisterLogin {

    private static final Logger LOG = LoggerFactory.getLogger(RegisterLoginService.class);
    private static final Duration FIRST_LOGIN_WINDOW = Duration.ofMinutes(30);

    private final UserLogins users;
    private final AccountProvider accounts;

    RegisterLoginService(UserLogins users, AccountProvider accounts) {
        this.users = users;
        this.accounts = accounts;
    }

    @Override
    public boolean register(LoginFacts facts) {
        LoginState state = users.findByKeycloakSub(facts.keycloakSub()).orElse(null);
        Instant authTime = facts.authTime();
        if (state == null || authTime == null) {
            return false;
        }
        boolean newLogin = state.lastLoginAt() == null || authTime.isAfter(state.lastLoginAt());
        Instant phone = state.phoneConnectedAt();
        // También con código: pudo escribirlo justo antes de que le quitaran el celular
        if (facts.checkProvider() || newLogin || (phone == null && facts.otpInToken())) {
            Optional<List<Instant>> phones = phonesInKeycloak(facts.keycloakSub());
            if (phones.isEmpty()) {
                // Un fallo de Keycloak nunca abre un acceso delicado (SC-007). Sin registrarlo, se pregunta otra vez
                return false;
            }
            if (phones.get().size() > 1) {
                removeHiddenPhones(state.id(), facts.keycloakSub());
                return false;
            }
            phone = phones.get().stream().findFirst().orElse(null);
            if (newLogin || !Objects.equals(phone, state.phoneConnectedAt())) {
                users.recordLogin(state.id(), authTime, phone);
            }
        }
        return phone != null && (facts.otpInToken() || isFirstConnectionLogin(phone, authTime));
    }

    private Optional<List<Instant>> phonesInKeycloak(UUID keycloakSub) {
        try {
            return Optional.of(accounts.phonesConnectedAt(keycloakSub));
        } catch (BusinessException unavailable) {
            return Optional.empty();
        }
    }

    /**
     * Cada persona conecta un solo celular. Otro más lo pudo conectar alguien que solo sabe la contraseña, con una página
     * que dejó abierta antes: se queda el primero y todos vuelven a entrar.
     */
    private void removeHiddenPhones(UUID userId, UUID keycloakSub) {
        LOG.warn("Cuenta {} con más de un celular: se quitan los últimos y se cierran sus sesiones", userId);
        users.closeSessions(userId, Instant.now());
        try {
            accounts.closeSessions(keycloakSub);
            accounts.removeExtraPhones(keycloakSub);
        } catch (BusinessException unavailable) {
            LOG.warn("Keycloak no respondió: la cuenta {} conserva sus celulares hasta su próximo ingreso", userId);
        }
    }

    private static boolean isFirstConnectionLogin(Instant connectedAt, Instant authTime) {
        // auth_time en JWT tiene precisión de segundos; createdDate de Keycloak viene en milisegundos
        Instant connectedSec = connectedAt.truncatedTo(ChronoUnit.SECONDS);
        return !connectedSec.isAfter(authTime.plusSeconds(1))
                && !connectedAt.isBefore(authTime.minus(FIRST_LOGIN_WINDOW));
    }
}
