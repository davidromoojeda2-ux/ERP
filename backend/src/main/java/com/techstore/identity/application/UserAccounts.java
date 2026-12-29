package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.UserAccountUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.identity.domain.user.TemporaryPassword;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Cuidar la cuenta de una persona con el orden de research R11: lo que da acceso pasa primero por Keycloak, y si no
 * responde nada cambió; lo que lo quita se guarda primero en PostgreSQL y el ERP lo aplica al instante aunque Keycloak
 * esté caído.
 */
@Service
class UserAccounts implements UserAccountUseCase {

    private final AccountCare care;
    private final UserAccountStore store;
    private final AccountProvider accounts;
    private final AccountStatusWriter writer;
    private final TemporaryPasswords passwords;
    private final Actors actors;

    UserAccounts(
            AccountCare care,
            UserAccountStore store,
            AccountProvider accounts,
            AccountStatusWriter writer,
            TemporaryPasswords passwords,
            Actors actors) {
        this.care = care;
        this.store = store;
        this.accounts = accounts;
        this.writer = writer;
        this.passwords = passwords;
        this.actors = actors;
    }

    @Override
    public NewPassword givePassword(UUID userId) {
        care.require(userId, AccountAction.GIVE_PASSWORD);
        Account target = find(userId);
        if (!target.active()) {
            throw AccountStatusWriter.inactive();
        }
        TemporaryPassword password = passwords.next(target.username());
        accounts.setTemporaryPassword(target.keycloakSub(), password.value());
        UserSummary user = writer.passwordGiven(userId, password, actors.person());
        return new NewPassword(user, password.value(), password.expiresAt());
    }

    @Override
    public UserSummary unlock(UUID userId) {
        care.require(userId, AccountAction.UNLOCK);
        if (!accounts.unlock(find(userId).keycloakSub())) {
            return store.summary(userId);
        }
        return writer.unlocked(userId, actors.person());
    }

    @Override
    public UserSummary closeSessions(UUID userId) {
        care.require(userId, AccountAction.CLOSE_SESSIONS);
        return writer.closeSessions(userId, actors.person());
    }

    @Override
    public UserSummary deactivate(DeactivateUserCommand command) {
        // A una misma le responde quien guarda: antes hay que saber si es la última Administradora (CU-19-E27)
        Actor actor = actors.person();
        if (!command.userId().equals(actor.userId())) {
            care.require(command.userId(), AccountAction.DEACTIVATE);
        }
        String reason = UserInput.reason(command.reason());
        return writer.deactivate(command.userId(), command.expectedVersion(), reason, actor);
    }

    @Override
    public NewPassword reactivate(UUID userId, long expectedVersion) {
        care.require(userId, AccountAction.REACTIVATE);
        Account target = find(userId);
        AccountStatusWriter.requireInactive(target, expectedVersion);
        TemporaryPassword password = passwords.next(target.username());
        // La contraseña antes que el ingreso: la que tenía al irse ya no abre nada
        accounts.setTemporaryPassword(target.keycloakSub(), password.value());
        accounts.setEnabled(target.keycloakSub(), true);
        try {
            UserSummary user = writer.reactivate(userId, expectedVersion, password, actors.person());
            return new NewPassword(user, password.value(), password.expiresAt());
        } catch (RuntimeException notSaved) {
            disableAgain(target, notSaved);
            throw notSaved;
        }
    }

    /** No se guardó, así que sigue de baja: Keycloak vuelve a quedar como dice PostgreSQL. */
    private void disableAgain(Account target, RuntimeException notSaved) {
        try {
            // Si otra persona la reactivó mientras tanto, se queda encendida
            if (!find(target.id()).active()) {
                accounts.setEnabled(target.keycloakSub(), false);
            }
        } catch (RuntimeException failure) {
            // Encendida en Keycloak no abre nada: el ERP rechaza a quien está de baja
            notSaved.addSuppressed(failure);
        }
    }

    private Account find(UUID userId) {
        return store.find(userId).orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
    }
}
