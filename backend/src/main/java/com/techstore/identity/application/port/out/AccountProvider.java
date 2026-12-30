package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.account.ConnectedPhone;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Administración de cuentas en el proveedor de identidad (research R11). */
public interface AccountProvider {

    /**
     * Bloqueo por intentos fallidos.
     *
     * @param until desde cuándo puede volver a intentar
     */
    record Lock(Instant since, Instant until) {}

    /** Qué cambió una persona en la página de ingreso. */
    enum CredentialKind {
        PASSWORD,
        PHONE
    }

    /**
     * Un cambio que hizo la propia persona en la página de ingreso (specs/009, R19).
     *
     * @param eventId el del aviso del proveedor: no se repite
     * @param sessionId el {@code sid} de la sesión que lo hizo, o {@code null} si no se sabe
     * @param fromApp si lo abrió la app y no la web
     */
    record CredentialChange(
            UUID eventId,
            UUID keycloakSub,
            CredentialKind kind,
            Instant occurredAt,
            String sessionId,
            boolean fromApp) {}

    /**
     * Una sesión abierta en la app.
     *
     * @param id su {@code sid}
     * @param startedAt cuándo empezó
     */
    record AppSession(String id, Instant startedAt) {}

    /**
     * Lo que el proveedor sabe de una cuenta ahora mismo.
     *
     * @param lock {@code null} si no está bloqueada
     * @param appSessions las abiertas en la app
     */
    record AccountState(Lock lock, List<AppSession> appSessions) {

        public AccountState {
            appSessions = List.copyOf(appSessions);
        }
    }

    /**
     * Crea la cuenta sin contraseña, marcada con la clave del intento (research R12). Si ya existe y la creó ese mismo
     * intento, la adopta.
     *
     * @return el {@code sub} de la cuenta
     * @throws com.techstore.shared.error.BusinessException {@code USERNAME_TAKEN} si ya existe y no es de este intento
     */
    UUID createAccount(String username, String email, UUID creationKey);

    /**
     * Pone una contraseña que obliga a crear una propia en el siguiente ingreso, cierra sus sesiones y quita el bloqueo:
     * quien la olvidó suele llegar bloqueado (FR-021, CU-19-E40).
     */
    void setTemporaryPassword(UUID keycloakSub, String password);

    /**
     * Borra la contraseña temporal si la persona todavía no creó la suya (research R13).
     *
     * @param dueAt cuándo venció: una dada después es otra y se queda
     */
    void expireTemporaryPassword(UUID keycloakSub, Instant dueAt);

    /** Corrige el correo; {@code null} lo quita (FR-016). */
    void updateEmail(UUID keycloakSub, String email);

    /** Cuentas bloqueadas por intentos ahora mismo; vacío si el proveedor no responde (research R15). */
    Set<UUID> lockedAccounts();

    /** Bloqueo y sesiones de la app de una cuenta; vacío si el proveedor no responde (research R14 y R15). */
    Optional<AccountState> stateOf(UUID keycloakSub);

    /**
     * Quita el bloqueo por intentos (FR-023).
     *
     * @return {@code false} si no estaba bloqueada
     */
    boolean unlock(UUID keycloakSub);

    /** Permite o impide el ingreso (FR-020). */
    void setEnabled(UUID keycloakSub, boolean enabled);

    /** Cuándo conectó cada celular, del primero al último. Vacío si aún no conecta ninguno. */
    List<Instant> phonesConnectedAt(UUID keycloakSub);

    /** Los cambios de todos desde entonces, del más antiguo al más nuevo. El proveedor los recuerda 24 horas. */
    List<CredentialChange> credentialChanges(Instant since);

    /** Los de una persona. */
    List<CredentialChange> credentialChanges(UUID keycloakSub, Instant since);

    /** Los celulares conectados, del primero al último. */
    List<ConnectedPhone> phones(UUID keycloakSub);

    /** Borra ese celular y ningún otro; si ya no está, no hay nada que hacer. */
    void removePhone(UUID keycloakSub, UUID phoneId);

    /** Deja solo el primer celular que conectó. */
    void removeExtraPhones(UUID keycloakSub);

    /** Borra el celular conectado para que deba conectar uno nuevo (FR-026). */
    void removePhone(UUID keycloakSub);

    /** Cierra las sesiones abiertas en el proveedor (R14). */
    void closeSessions(UUID keycloakSub);

    /** Incluye o retira la cuenta del grupo que exige código del celular al entrar (R10). */
    void setPhoneRequired(UUID keycloakSub, boolean required);
}
