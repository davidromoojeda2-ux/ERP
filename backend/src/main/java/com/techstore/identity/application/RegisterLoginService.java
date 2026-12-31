package com.techstore.identity.application;

import com.techstore.identity.api.LoginFacts;
import com.techstore.identity.api.RegisterLogin;
import com.techstore.identity.application.port.out.AccountChanges;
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
    private final SettleAccountChanges settle;
    private final AccountChanges changes;

    RegisterLoginService(
            UserLogins users, AccountProvider accounts, SettleAccountChanges settle, AccountChanges changes) {
        this.users = users;
        this.accounts = accounts;
        this.settle = settle;
        this.changes = changes;
    }

    @Override
    public boolean register(LoginFacts facts) {
        return facts.authTime() != null
                && users.findByKeycloakSub(facts.keycloakSub())
                        .filter(state -> phone(facts, state)
                                .filter(phone -> facts.otpInToken() || connectedItToEnter(facts, state, phone))
                                .isPresent())
                        .isPresent();
    }

    private Optional<Instant> phone(LoginFacts facts, LoginState state) {
        return facts.checkProvider() || isNewLogin(facts, state)
                ? confirmedPhone(facts, state)
                : Optional.ofNullable(state.phoneConnectedAt());
    }

    private Optional<Instant> confirmedPhone(LoginFacts facts, LoginState state) {
        List<Instant> phones;
        try {
            phones = accounts.phonesConnectedAt(facts.keycloakSub());
            if (phones.size() > 1 || !Objects.equals(first(phones), state.phoneConnectedAt())) {
                // Un celular que el ERP no conoce: puede ser un cambio que nadie aplicó todavía (specs/009, R22)
                settle.settle(facts.keycloakSub());
                phones = accounts.phonesConnectedAt(facts.keycloakSub());
            }
        } catch (BusinessException unavailable) {
            // Un fallo de Keycloak nunca abre un acceso delicado (SC-007). Sin registrarlo, se pregunta otra vez
            return Optional.empty();
        }
        if (phones.size() > 1) {
            // Es su cambio en curso: no se borra nada y este ingreso no cuenta como con código
            if (!isChangingPhone(facts.keycloakSub(), state.id())) {
                removeHiddenPhones(state.id(), facts.keycloakSub());
            }
            return Optional.empty();
        }
        Optional<Instant> phone = Optional.ofNullable(first(phones));
        if (isNewLogin(facts, state) || !Objects.equals(phone.orElse(null), state.phoneConnectedAt())) {
            users.recordLogin(state.id(), facts.authTime(), phone.orElse(null));
        }
        return phone;
    }

    /** Primero el permiso y después lo pendiente: al decidir el cambio, uno se borra y lo otro aparece. */
    private boolean isChangingPhone(UUID keycloakSub, UUID userId) {
        return changes.permit(userId)
                        .filter(permit -> Instant.now().isBefore(permit.expiresAt()))
                        .isPresent()
                || !changes.pending(keycloakSub).isEmpty();
    }

    /**
     * Lo conectó en este mismo ingreso, así que lo tiene en la mano. Si fue en otra sesión, quien dejó su ingreso a medias
     * solo probó la contraseña.
     */
    private boolean connectedItToEnter(LoginFacts facts, LoginState state, Instant phone) {
        return isFirstConnectionLogin(phone, facts.authTime()) && changes.connectedPhone(state.id(), facts.sessionId());
    }

    private static Instant first(List<Instant> phones) {
        return phones.isEmpty() ? null : phones.getFirst();
    }

    private static boolean isNewLogin(LoginFacts facts, LoginState state) {
        return state.lastLoginAt() == null || facts.authTime().isAfter(state.lastLoginAt());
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
