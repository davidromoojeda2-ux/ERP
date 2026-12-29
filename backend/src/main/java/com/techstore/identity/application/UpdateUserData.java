package com.techstore.identity.application;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.UpdateUserDataUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.identity.domain.user.PersonData;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Objects;
import org.springframework.stereotype.Service;

/**
 * Corrige nombre y correo (FR-016). El correo cambia primero en Keycloak: si no responde, nada cambió (research R11).
 */
@Service
class UpdateUserData implements UpdateUserDataUseCase {

    private final AccountCare care;
    private final UserAccountStore store;
    private final AccountProvider accounts;
    private final UserAccountWriter writer;
    private final Actors actors;

    UpdateUserData(
            AccountCare care,
            UserAccountStore store,
            AccountProvider accounts,
            UserAccountWriter writer,
            Actors actors) {
        this.care = care;
        this.store = store;
        this.accounts = accounts;
        this.writer = writer;
        this.actors = actors;
    }

    @Override
    public UserSummary execute(UpdateUserDataCommand command) {
        care.require(command.userId(), AccountAction.EDIT_DATA);
        PersonData data = UserInput.data(command.displayName(), command.email());
        String reason = UserInput.reason(command.reason());
        Account target = store.find(command.userId())
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
        if (target.version() != command.expectedVersion()) {
            throw BusinessException.changedByOther("USER_VERSION_CONFLICT", target.updatedByName(), target.updatedAt());
        }
        if (!Objects.equals(target.data().email(), data.email())) {
            accounts.updateEmail(target.keycloakSub(), data.email());
        }
        return writer.updateData(command.userId(), command.expectedVersion(), data, reason, actors.person());
    }
}
