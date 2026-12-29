package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.out.AccessLock;
import com.techstore.identity.application.port.out.ProfileAssignments;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Visibility;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.access.EffectiveAccess;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.identity.domain.policy.SensitiveAccountPolicy;
import com.techstore.identity.domain.policy.SensitiveAccountPolicy.Keeper;
import com.techstore.identity.domain.policy.SensitiveAccountPolicy.Person;
import com.techstore.identity.domain.user.AssignmentPlan.Row;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Quién puede cuidar la cuenta de quién, con los accesos de las dos personas (FR-028, FR-029, CU-19-E44). */
@Service
class AccountCare {

    private final CurrentAuthorization current;
    private final AccessLock lock;
    private final ProfileAssignments assignments;
    private final UserAccountStore store;

    AccountCare(CurrentAuthorization current, AccessLock lock, ProfileAssignments assignments, UserAccountStore store) {
        this.current = current;
        this.lock = lock;
        this.assignments = assignments;
        this.store = store;
    }

    /** Antes de llamar a Keycloak: con los accesos leídos al empezar la solicitud. */
    void require(UUID personId, AccountAction action) {
        AuthorizationContext context = current.get();
        // La cuenta propia siempre se ve; de otra que no es de sus sucursales no se dice ni que existe
        if (!context.userId().equals(personId) && !store.isVisible(personId, visibility(context))) {
            throw new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND");
        }
        check(action, keeper(context, action), person(personId));
    }

    /**
     * Dentro de la transacción que guarda: espera su turno y vuelve a leer de la base los accesos de las dos personas.
     * Mientras esperaba, otra pudo quitarle el permiso a quien actúa o dar un acceso delicado a la otra (research R6).
     */
    void lockFor(UUID actorId, UUID personId, AccountAction action) {
        lock.acquire();
        check(action, keeper(actorId, action), person(personId));
    }

    /** Lo que quien mira puede hacer con esa persona; con lo que no, el servidor respondería 403. */
    Predicate<AccountAction> allowedOn(AuthorizationContext context, UUID personId) {
        Person person = person(personId);
        return action -> context.allows(action.permission())
                && SensitiveAccountPolicy.allows(action, keeper(context, action), person);
    }

    static Visibility visibility(AuthorizationContext context) {
        Set<UUID> branches = new HashSet<>(context.branchesWith(IdentityPermissions.USER_VIEW));
        branches.addAll(context.branchesWith(IdentityPermissions.PROFILE_ASSIGN));
        return new Visibility(context.administrator(), branches, context.allows(IdentityPermissions.USER_VIEW));
    }

    private static void check(AccountAction action, Keeper keeper, Person person) {
        // Sin el permiso en ninguna sucursal no hay nada que comparar: una persona sin sucursales abiertas pasaría
        if (keeper.branches().isEmpty()) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "FORBIDDEN");
        }
        SensitiveAccountPolicy.check(action, keeper, person);
    }

    private static Keeper keeper(AuthorizationContext context, AccountAction action) {
        return new Keeper(context.userId(), context.administrator(), context.branchesWith(action.permission()));
    }

    private Keeper keeper(UUID actorId, AccountAction action) {
        if (!store.isActive(actorId)) {
            return new Keeper(actorId, false, Set.of());
        }
        // El código del celular ya se exigió al entrar a la operación
        EffectiveAccess access = EffectiveAccess.of(assignments.of(actorId), assignments.branches(), true);
        Set<UUID> branches = access.grants().entrySet().stream()
                .filter(entry -> entry.getValue().permissions().contains(action.permission()))
                .map(Map.Entry::getKey)
                .map(Branch::id)
                .collect(Collectors.toSet());
        return new Keeper(actorId, access.administrator(), branches);
    }

    /** Solo cuentan las sucursales abiertas: en una cerrada nadie tiene accesos, tampoco quien la cuida. */
    private Person person(UUID personId) {
        Set<UUID> open = assignments.branches().stream()
                .filter(Branch::isActive)
                .map(Branch::id)
                .collect(Collectors.toSet());
        Set<UUID> branches = new HashSet<>();
        for (Row row : store.rowsOf(personId)) {
            if (row.branchId() == null) {
                branches.addAll(open);
            } else if (open.contains(row.branchId())) {
                branches.add(row.branchId());
            }
        }
        return new Person(personId, store.hasSensitiveAccess(personId), branches);
    }
}
