package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.application.port.in.CreateUserUseCase.CreatedUser;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.NewAccount;
import com.techstore.identity.domain.user.AssignmentPlan;
import com.techstore.identity.domain.user.SearchKey;
import com.techstore.identity.domain.user.TemporaryPassword;
import com.techstore.identity.domain.user.UserCreation;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.id.Uuid7;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Los pasos de research R12 que comparten la pantalla y el equipo técnico (R18): Keycloak sin contraseña, PostgreSQL con
 * su evento y al final la contraseña temporal. Ninguna llamada a Keycloak ocurre con una transacción abierta (R11).
 */
@Service
class AccountCreation {

    private final UserAccountStore store;
    private final AccountProvider accounts;
    private final UserAccountWriter writer;
    private final TemporaryPasswords passwords;

    AccountCreation(
            UserAccountStore store, AccountProvider accounts, UserAccountWriter writer, TemporaryPasswords passwords) {
        this.store = store;
        this.accounts = accounts;
        this.writer = writer;
        this.passwords = passwords;
    }

    /** @param createdBy {@code null} si la crea el equipo técnico */
    CreatedUser create(UserCreation creation, UUID key, String fingerprint, UUID createdBy, Actor actor) {
        AssignmentPlan plan =
                AssignmentPlan.single(creation.assignment(), store.assignableProfiles(), store.branchIds());
        String username = creation.username().value();
        if (store.usernameExists(username)) {
            throw new BusinessException(ErrorKind.CONFLICT, "USERNAME_TAKEN");
        }

        UUID sub = accounts.createAccount(username, creation.data().email(), key);
        TemporaryPassword password = passwords.next(username);
        UserSummary user = writer.create(new UserAccountWriter.Creation(
                new NewAccount(
                        Uuid7.next(),
                        sub,
                        username,
                        creation.data(),
                        SearchKey.of(creation.data().displayName(), username),
                        key,
                        fingerprint,
                        plan.rows(),
                        createdBy,
                        password.issuedAt(),
                        password.expiresAt()),
                actor));
        accounts.setTemporaryPassword(sub, password.value());
        return new CreatedUser(user, password.value(), password.expiresAt());
    }
}
