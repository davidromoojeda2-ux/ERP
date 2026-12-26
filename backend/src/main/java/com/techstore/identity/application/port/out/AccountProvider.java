package com.techstore.identity.application.port.out;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Administración de cuentas en el proveedor de identidad (research R11). */
public interface AccountProvider {

    /**
     * Crea la cuenta sin contraseña, marcada con la clave del intento (research R12). Si ya existe y la creó ese mismo
     * intento, la adopta.
     *
     * @return el {@code sub} de la cuenta
     * @throws com.techstore.shared.error.BusinessException {@code USERNAME_TAKEN} si ya existe y no es de este intento
     */
    UUID createAccount(String username, String email, UUID creationKey);

    /** Pone una contraseña que obliga a crear una propia en el siguiente ingreso y cierra sus sesiones (FR-021). */
    void setTemporaryPassword(UUID keycloakSub, String password);

    /** Borra la contraseña temporal si la persona todavía no creó la suya (research R13). */
    void expireTemporaryPassword(UUID keycloakSub);

    /** Corrige el correo; {@code null} lo quita (FR-016). */
    void updateEmail(UUID keycloakSub, String email);

    /** Cuentas bloqueadas por intentos ahora mismo; vacío si el proveedor no responde (research R15). */
    Set<UUID> lockedAccounts();

    /** Cuándo conectó cada celular, del primero al último. Vacío si aún no conecta ninguno. */
    List<Instant> phonesConnectedAt(UUID keycloakSub);

    /** Deja solo el primer celular que conectó. */
    void removeExtraPhones(UUID keycloakSub);

    /** Borra el celular conectado para que deba conectar uno nuevo (FR-026). */
    void removePhone(UUID keycloakSub);

    /** Cierra las sesiones abiertas en el proveedor (R14). */
    void closeSessions(UUID keycloakSub);

    /** Incluye o retira la cuenta del grupo que exige código del celular al entrar (R10). */
    void setPhoneRequired(UUID keycloakSub, boolean required);
}
