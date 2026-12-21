package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.application.port.out.UserPhoneStore;
import com.techstore.identity.application.port.out.UserPhoneStore.UserTarget;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Quita el celular de una persona en Keycloak primero y luego en PostgreSQL, sin mantener transacciones abiertas hacia
 * el proveedor (T036, FR-026, research R11).
 */
@Service
class RemoveUserPhone implements RemoveUserPhoneUseCase {

    private final AccessChange accessChange;
    private final UserPhoneStore store;
    private final AccountProvider accounts;
    private final UserLogins logins;
    private final PhoneRemovalWriter writer;

    RemoveUserPhone(
            AccessChange accessChange,
            UserPhoneStore store,
            AccountProvider accounts,
            UserLogins logins,
            PhoneRemovalWriter writer) {
        this.accessChange = accessChange;
        this.store = store;
        this.accounts = accounts;
        this.logins = logins;
        this.writer = writer;
    }

    @Override
    public UserSummary execute(RemoveUserPhoneCommand command) {
        if (!command.identityChecked()) {
            throw BusinessException.invalid(
                    List.of(new FieldError("identityChecked", "REQUIRED", "Confirma que verificaste su identidad.")));
        }
        AuthorizationContext actor = accessChange.requireAdministrator();
        accessChange.forbidSelf(actor, command.userId());

        UserTarget target = store.findById(command.userId())
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));

        if (target.phoneConnectedAt() == null
                && accounts.phonesConnectedAt(target.keycloakSub()).isEmpty()) {
            throw new BusinessException(ErrorKind.CONFLICT, "PHONE_NOT_CONNECTED");
        }

        // Primero Keycloak: si no cierra las sesiones (503), PostgreSQL queda intacto (research R11). El celular va al
        // final: si se quitara antes y fallara el cierre, repetir diría que no tiene celular y sus sesiones seguirían
        // abiertas
        accounts.closeSessions(target.keycloakSub());
        // Corte en el ERP antes de borrar el celular: si después falla la base, repetir daría 409 y las sesiones del
        // BFF, que no dependen de Keycloak, seguirían abiertas. record() vuelve a cortar con la hora final
        logins.closeSessions(target.id(), Instant.now());
        accounts.removePhone(target.keycloakSub());

        return writer.record(target.id(), actor.userId(), command.reason().trim());
    }
}
