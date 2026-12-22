package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.application.port.in.CreateUserUseCase;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.CreatedWithKey;
import com.techstore.identity.application.port.out.UserAccountStore.NewAccount;
import com.techstore.identity.domain.user.AssignmentPlan;
import com.techstore.identity.domain.user.SearchKey;
import com.techstore.identity.domain.user.TemporaryPassword;
import com.techstore.identity.domain.user.UserCreation;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.id.Uuid7;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Crea la cuenta en el orden de research R12: Keycloak sin contraseña, PostgreSQL con su evento y al final la
 * contraseña temporal. Ninguna llamada a Keycloak ocurre con una transacción abierta (R11).
 */
@Service
class CreateUser implements CreateUserUseCase {

    private final AccessChange accessChange;
    private final UserAccountStore store;
    private final AccountProvider accounts;
    private final UserAccountWriter writer;
    private final TemporaryPasswords passwords;
    private final Actors actors;

    CreateUser(
            AccessChange accessChange,
            UserAccountStore store,
            AccountProvider accounts,
            UserAccountWriter writer,
            TemporaryPasswords passwords,
            Actors actors) {
        this.accessChange = accessChange;
        this.store = store;
        this.accounts = accounts;
        this.writer = writer;
        this.passwords = passwords;
        this.actors = actors;
    }

    @Override
    public CreatedUser execute(CreateUserCommand command) {
        AuthorizationContext actor = accessChange.requireAdministrator();
        UserCreation creation = UserInput.creation(command);
        String fingerprint = creation.fingerprint();

        Optional<CreatedWithKey> earlier = store.findByCreationKey(command.idempotencyKey());
        if (earlier.isPresent()) {
            return repeated(earlier.get(), fingerprint);
        }
        AssignmentPlan plan =
                AssignmentPlan.single(creation.assignment(), store.assignableProfiles(), store.branchIds());
        String username = creation.username().value();
        if (store.usernameExists(username)) {
            throw new BusinessException(ErrorKind.CONFLICT, "USERNAME_TAKEN");
        }

        UUID sub = accounts.createAccount(username, creation.data().email(), command.idempotencyKey());
        TemporaryPassword password = passwords.next(username);
        UserSummary user = writer.create(new UserAccountWriter.Creation(
                new NewAccount(
                        Uuid7.next(),
                        sub,
                        username,
                        creation.data(),
                        SearchKey.of(creation.data().displayName(), username),
                        command.idempotencyKey(),
                        fingerprint,
                        plan.rows(),
                        actor.userId(),
                        password.issuedAt(),
                        password.expiresAt()),
                actors.person()));
        accounts.setTemporaryPassword(sub, password.value());
        return new CreatedUser(user, password.value(), password.expiresAt());
    }

    /** El mismo intento otra vez: la cuenta, sin otra contraseña (CU-19-E22). */
    private CreatedUser repeated(CreatedWithKey earlier, String fingerprint) {
        if (!earlier.fingerprint().equals(fingerprint)) {
            throw new BusinessException(ErrorKind.CONFLICT, "IDEMPOTENCY_KEY_REUSED");
        }
        return new CreatedUser(store.summary(earlier.userId()), null, null);
    }
}
