package com.techstore.identity.domain.policy;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Quién cuida la cuenta de quién (FR-028, FR-029). Sin esta regla, quien puede dar contraseñas entraría con la cuenta de
 * la Administradora.
 */
public final class SensitiveAccountPolicy {

    private SensitiveAccountPolicy() {}

    /**
     * Quien hace el cambio.
     *
     * @param branches donde tiene el permiso de esa acción
     */
    public record Keeper(UUID id, boolean administrator, Set<UUID> branches) {

        public Keeper {
            branches = Set.copyOf(branches);
        }
    }

    /**
     * La persona de la cuenta.
     *
     * @param sensitive si tiene algún acceso delicado (FR-024)
     * @param branches todas las suyas
     */
    public record Person(UUID id, boolean sensitive, Set<UUID> branches) {

        public Person {
            branches = Set.copyOf(branches);
        }
    }

    /** @throws BusinessException {@code OWN_ACCOUNT}, {@code SENSITIVE_ACCOUNT} u {@code OUTSIDE_BRANCHES} */
    public static void check(AccountAction action, Keeper keeper, Person person) {
        rejection(action, keeper, person).ifPresent(code -> {
            throw new BusinessException(ErrorKind.FORBIDDEN, code);
        });
    }

    public static boolean allows(AccountAction action, Keeper keeper, Person person) {
        return rejection(action, keeper, person).isEmpty();
    }

    private static Optional<String> rejection(AccountAction action, Keeper keeper, Person person) {
        if (keeper.id().equals(person.id()) && !action.onOneself()) {
            return Optional.of("OWN_ACCOUNT");
        }
        if (keeper.administrator()) {
            return Optional.empty();
        }
        if (person.sensitive()) {
            return Optional.of("SENSITIVE_ACCOUNT");
        }
        return keeper.branches().containsAll(person.branches()) ? Optional.empty() : Optional.of("OUTSIDE_BRANCHES");
    }
}
