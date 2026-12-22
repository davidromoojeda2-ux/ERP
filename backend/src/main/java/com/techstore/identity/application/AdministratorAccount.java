package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.application.port.in.AssignmentInput;
import com.techstore.identity.application.port.in.CreateUserUseCase.CreateUserCommand;
import com.techstore.identity.application.port.in.CreateUserUseCase.CreatedUser;
import com.techstore.identity.application.port.in.system.AdministratorAccountUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.domain.user.AssignableProfile;
import com.techstore.identity.domain.user.TemporaryPassword;
import com.techstore.identity.domain.user.UserCreation;
import com.techstore.identity.domain.user.Username;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** La primera Administradora y su recuperación por el equipo técnico (research R18), con los pasos de R11 y R12. */
@Service
class AdministratorAccount implements AdministratorAccountUseCase {

    private final UserAccountStore store;
    private final AccountProvider accounts;
    private final UserLogins logins;
    private final AccountCreation creation;
    private final AdministratorRecoveryWriter recovery;
    private final TemporaryPasswords passwords;

    AdministratorAccount(
            UserAccountStore store,
            AccountProvider accounts,
            UserLogins logins,
            AccountCreation creation,
            AdministratorRecoveryWriter recovery,
            TemporaryPasswords passwords) {
        this.store = store;
        this.accounts = accounts;
        this.logins = logins;
        this.creation = creation;
        this.recovery = recovery;
        this.passwords = passwords;
    }

    @Override
    public IssuedPassword createFirst(String username, String displayName, String email) {
        if (store.anyActiveAdministrator()) {
            throw new BusinessException(ErrorKind.CONFLICT, "ADMINISTRATOR_EXISTS");
        }
        UUID administrator = store.assignableProfiles().values().stream()
                .filter(AssignableProfile::administrator)
                .map(AssignableProfile::id)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Falta el perfil Administrador en la semilla"));
        // La misma clave en cada intento: si Keycloak ya tiene la cuenta, la adopta en vez de crear otra (R12)
        UUID key = UUID.nameUUIDFromBytes(
                ("techstore-admin:" + String.valueOf(username).strip()).getBytes(StandardCharsets.UTF_8));
        UserCreation input = UserInput.creation(new CreateUserCommand(
                key, username, displayName, email, new AssignmentInput(administrator, true, Set.of())));
        CreatedUser created = creation.create(input, key, input.fingerprint(), null, Actor.technicalTeam());
        return new IssuedPassword(created.user().username(), created.temporaryPassword(), created.expiresAt());
    }

    @Override
    public IssuedPassword recover(String username) {
        Account administrator = store.findActiveAdministrator(
                        Username.of(username).value())
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "ADMINISTRATOR_NOT_FOUND"));
        UUID sub = administrator.keycloakSub();

        // Primero Keycloak y el corte de sesiones del ERP, como al quitar un celular (R11); la contraseña va al final,
        // después de guardar su vencimiento, igual que al crear una cuenta (R12)
        accounts.closeSessions(sub);
        logins.closeSessions(administrator.id(), Instant.now());
        accounts.removePhone(sub);
        TemporaryPassword password = passwords.next(administrator.username());
        recovery.record(administrator, password);
        accounts.setTemporaryPassword(sub, password.value());
        return new IssuedPassword(administrator.username(), password.value(), password.expiresAt());
    }
}
