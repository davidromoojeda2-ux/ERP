package com.techstore.identity.application.port.out;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Administración de cuentas en el proveedor de identidad (research R11). */
public interface AccountProvider {

    /** Cuándo conectó su celular en el proveedor, o vacío si aún no lo conecta. */
    Optional<Instant> phoneConnectedAt(UUID keycloakSub);

    /** Borra el celular conectado para que deba conectar uno nuevo (FR-026). */
    void removePhone(UUID keycloakSub);

    /** Cierra las sesiones abiertas en el proveedor (R14). */
    void closeSessions(UUID keycloakSub);

    /** Incluye o retira la cuenta del grupo que exige código del celular al entrar (R10). */
    void setPhoneRequired(UUID keycloakSub, boolean required);
}
