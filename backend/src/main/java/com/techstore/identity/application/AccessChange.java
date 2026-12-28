package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.application.port.out.AccessLock;
import com.techstore.identity.application.port.out.ProfileAssignments;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.domain.access.EffectiveAccess;
import com.techstore.identity.domain.policy.AdministratorPolicy;
import com.techstore.identity.domain.user.AssignableProfile;
import com.techstore.identity.domain.user.AssignmentPlan.Row;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Un cambio de accesos a la vez, decidido con los accesos de ese momento (research R6).
 *
 * <p>Puerta temporal: hasta US6 y US7, solo el Administrador cambia cuentas y perfiles (specs/007, T036, plan.md).
 */
@Service
class AccessChange {

    private final CurrentAuthorization current;
    private final AccessLock lock;
    private final ProfileAssignments assignments;
    private final UserAccountStore accounts;

    AccessChange(
            CurrentAuthorization current, AccessLock lock, ProfileAssignments assignments, UserAccountStore accounts) {
        this.current = current;
        this.lock = lock;
        this.assignments = assignments;
        this.accounts = accounts;
    }

    /** Antes de llamar a Keycloak: con los accesos leídos al empezar la solicitud. */
    AuthorizationContext requireAdministrator() {
        AuthorizationContext context = current.get();
        if (!context.administrator()) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "ADMINISTRATOR_ONLY");
        }
        return context;
    }

    /**
     * Dentro de la transacción que guarda: espera su turno y vuelve a leer de la base si quien actúa sigue siendo
     * Administrador. Mientras esperaba, otra persona pudo quitarle el perfil o darla de baja.
     */
    void lockAsAdministrator(UUID actorId) {
        lock.acquire();
        boolean administrator = accounts.isActive(actorId)
                && EffectiveAccess.of(assignments.of(actorId), assignments.branches(), true)
                        .administrator();
        if (!administrator) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "ADMINISTRATOR_ONLY");
        }
    }

    /** El equipo técnico desde el servidor (research R18): sin persona que revisar, pero también por turno. */
    void lockAsTechnicalTeam() {
        lock.acquire();
    }

    /**
     * Si con este cambio la persona deja de ser Administradora, queda otra y no es ella quien lo decide (RN-25). Al
     * guardar se llama ya con el turno; sin él, dos cambios a la vez podrían dejar la tienda sin ninguna (R6).
     *
     * @param after los perfiles que le quedan; ninguno si se le da de baja
     */
    void requireAdministratorStays(UUID actorId, UUID personId, Set<Row> before, Set<Row> after) {
        Map<UUID, AssignableProfile> profiles = accounts.assignableProfiles();
        if (hasAdministrator(before, profiles) && !hasAdministrator(after, profiles)) {
            AdministratorPolicy.checkLoss(actorId, personId, accounts.anotherActiveAdministrator(personId));
        }
    }

    private static boolean hasAdministrator(Set<Row> rows, Map<UUID, AssignableProfile> profiles) {
        return rows.stream().anyMatch(row -> profiles.get(row.profileId()).administrator());
    }

    void forbidSelf(AuthorizationContext actor, UUID targetUserId) {
        if (actor.userId().equals(targetUserId)) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "OWN_ACCOUNT");
        }
    }
}
