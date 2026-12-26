package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.application.port.in.CreateUserUseCase;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.CreatedWithKey;
import com.techstore.identity.domain.user.UserCreation;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Optional;
import org.springframework.stereotype.Service;

/** Crea la cuenta desde la pantalla, una sola vez por clave de idempotencia (research R12). */
@Service
class CreateUser implements CreateUserUseCase {

    private final AccessChange accessChange;
    private final UserAccountStore store;
    private final AccountCreation creation;
    private final Actors actors;

    CreateUser(AccessChange accessChange, UserAccountStore store, AccountCreation creation, Actors actors) {
        this.accessChange = accessChange;
        this.store = store;
        this.creation = creation;
        this.actors = actors;
    }

    @Override
    public CreatedUser execute(CreateUserCommand command) {
        AuthorizationContext actor = accessChange.requireAdministrator();
        UserCreation input = UserInput.creation(command);
        String fingerprint = input.fingerprint();

        Optional<CreatedWithKey> earlier = store.findByCreationKey(command.idempotencyKey());
        if (earlier.isPresent()) {
            return repeated(earlier.get(), fingerprint);
        }
        return creation.create(input, command.idempotencyKey(), fingerprint, actor.userId(), actors.person());
    }

    /** El mismo intento otra vez: la cuenta, sin otra contraseña (CU-19-E22). */
    private CreatedUser repeated(CreatedWithKey earlier, String fingerprint) {
        if (!earlier.fingerprint().equals(fingerprint)) {
            throw new BusinessException(ErrorKind.CONFLICT, "IDEMPOTENCY_KEY_REUSED");
        }
        return new CreatedUser(store.summary(earlier.userId()), null, null);
    }
}
