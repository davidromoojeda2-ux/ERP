package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserAccountChanged.Kind;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.identity.domain.user.TemporaryPassword;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Guarda en PostgreSQL lo que cambia en una cuenta y publica su evento en la misma transacción (research R8, R9), con
 * los accesos revisados otra vez ya con el turno (R6). Ninguna llamada a Keycloak pasa por aquí.
 */
@Service
class AccountStatusWriter {

    private final UserAccountStore store;
    private final UserLogins logins;
    private final AccountCare care;
    private final AccessChange accessChange;
    private final ApplicationEventPublisher events;

    AccountStatusWriter(
            UserAccountStore store,
            UserLogins logins,
            AccountCare care,
            AccessChange accessChange,
            ApplicationEventPublisher events) {
        this.store = store;
        this.logins = logins;
        this.care = care;
        this.accessChange = accessChange;
        this.events = events;
    }

    /** La contraseña no llega al evento: solo que se dio una (FR-021). */
    @Transactional
    UserSummary passwordGiven(UUID userId, TemporaryPassword password, Actor actor) {
        care.lockFor(actor.userId(), userId, AccountAction.GIVE_PASSWORD);
        Account target = find(userId);
        if (!target.active()) {
            throw inactive();
        }
        Instant now = Instant.now();
        store.saveTemporaryPassword(userId, password.issuedAt(), password.expiresAt());
        logins.closeSessions(userId, now);
        publish(target, Kind.TEMPORARY_PASSWORD, null, List.of(temporary()), actor, now);
        return store.summary(userId);
    }

    @Transactional
    UserSummary unlocked(UUID userId, Actor actor) {
        care.lockFor(actor.userId(), userId, AccountAction.UNLOCK);
        publish(find(userId), Kind.UNLOCKED, null, List.of(), actor, Instant.now());
        return store.summary(userId);
    }

    /** El ERP deja de aceptarlas en la solicitud siguiente; en Keycloak las cierra el evento. */
    @Transactional
    UserSummary closeSessions(UUID userId, Actor actor) {
        care.lockFor(actor.userId(), userId, AccountAction.CLOSE_SESSIONS);
        Instant now = Instant.now();
        logins.closeSessions(userId, now);
        publish(find(userId), Kind.SESSIONS_CLOSED, null, List.of(), actor, now);
        return store.summary(userId);
    }

    @Transactional
    UserSummary deactivate(UUID userId, long expectedVersion, String reason, Actor actor) {
        if (userId.equals(actor.userId())) {
            // Con el turno: si es la última, eso es lo que hay que decirle, no que se lo pida a otra persona
            accessChange.lock();
            requireAdministratorStays(userId, actor);
        }
        care.lockFor(actor.userId(), userId, AccountAction.DEACTIVATE);
        Account target = find(userId);
        if (!target.active()) {
            // Reenviar lo ya guardado no es un choque (research R6)
            return store.summary(userId);
        }
        requireVersion(target, expectedVersion);
        requireAdministratorStays(userId, actor);
        Instant now = Instant.now();
        store.deactivate(userId, actor.userId(), now);
        publish(target, Kind.DEACTIVATED, reason, List.of(new FieldChange("Estado", "Activo", "De baja")), actor, now);
        return store.summary(userId);
    }

    @Transactional
    UserSummary reactivate(UUID userId, long expectedVersion, TemporaryPassword password, Actor actor) {
        care.lockFor(actor.userId(), userId, AccountAction.REACTIVATE);
        Account target = find(userId);
        requireInactive(target, expectedVersion);
        Instant now = Instant.now();
        store.reactivate(userId, actor.userId(), now);
        store.saveTemporaryPassword(userId, password.issuedAt(), password.expiresAt());
        publish(
                target,
                Kind.REACTIVATED,
                null,
                List.of(new FieldChange("Estado", "De baja", "Activo"), temporary()),
                actor,
                now);
        return store.summary(userId);
    }

    /** Quien la reactiva la vio de baja: si ya no lo está, otra persona se adelantó. */
    static void requireInactive(Account target, long expectedVersion) {
        if (target.active()) {
            throw changedByOther(target);
        }
        requireVersion(target, expectedVersion);
    }

    static BusinessException inactive() {
        return new BusinessException(ErrorKind.CONFLICT, "USER_INACTIVE");
    }

    private void requireAdministratorStays(UUID userId, Actor actor) {
        accessChange.requireAdministratorStays(actor.userId(), userId, store.rowsOf(userId), Set.of());
    }

    private static void requireVersion(Account target, long expectedVersion) {
        if (target.version() != expectedVersion) {
            throw changedByOther(target);
        }
    }

    private static BusinessException changedByOther(Account target) {
        return BusinessException.changedByOther("USER_VERSION_CONFLICT", target.updatedByName(), target.updatedAt());
    }

    private static FieldChange temporary() {
        return new FieldChange("Contraseña", null, "Temporal");
    }

    private Account find(UUID userId) {
        return store.find(userId).orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
    }

    private void publish(
            Account target, Kind kind, String reason, List<FieldChange> changes, Actor actor, Instant now) {
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(), now, actor, target.id(), target.data().displayName(), kind, reason, changes));
    }
}
