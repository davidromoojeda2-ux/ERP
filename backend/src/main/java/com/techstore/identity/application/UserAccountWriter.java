package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserProfilesChanged;
import com.techstore.identity.application.port.in.AssignmentInput;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserAccountStore.NewAccount;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.identity.domain.user.Assignment;
import com.techstore.identity.domain.user.AssignmentPlan;
import com.techstore.identity.domain.user.AssignmentPlan.Row;
import com.techstore.identity.domain.user.PersonData;
import com.techstore.identity.domain.user.SearchKey;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Guarda los cambios de cuentas en PostgreSQL y publica su evento en la misma transacción (research R8, R9), con un
 * cambio de accesos a la vez (R6). Ninguna llamada a Keycloak pasa por aquí.
 */
@Service
class UserAccountWriter {

    private final UserAccountStore store;
    private final AccessChange accessChange;
    private final AccountCare care;
    private final ApplicationEventPublisher events;

    UserAccountWriter(
            UserAccountStore store, AccessChange accessChange, AccountCare care, ApplicationEventPublisher events) {
        this.store = store;
        this.accessChange = accessChange;
        this.care = care;
        this.events = events;
    }

    /** Una cuenta nueva con quien la crea. */
    record Creation(NewAccount account, Actor actor) {}

    @Transactional
    UserSummary create(Creation creation) {
        NewAccount account = creation.account();
        lock(creation.actor());
        store.insert(account);
        Map<UUID, String> names = store.names(AssignmentText.ids(account.rows()));
        List<FieldChange> changes = new ArrayList<>();
        changes.add(new FieldChange("Usuario", null, account.username()));
        changes.add(new FieldChange("Nombre", null, account.data().displayName()));
        if (account.data().email() != null) {
            changes.add(new FieldChange("Correo", null, account.data().email()));
        }
        AssignmentText.byProfile(account.rows(), names)
                .forEach((profile, branches) -> changes.add(new FieldChange(profile, null, branches)));
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(),
                account.now(),
                creation.actor(),
                account.id(),
                account.data().displayName(),
                UserAccountChanged.Kind.CREATED,
                null,
                changes));
        return store.summary(account.id());
    }

    /** Los perfiles nuevos de una persona; si no cambia nada, no guarda ni registra (research R6). */
    @Transactional
    UserSummary replaceProfiles(
            UUID userId, long expectedVersion, List<AssignmentInput> requested, String reason, Actor actor) {
        lock(actor);
        Account target = current(userId, expectedVersion);
        Set<Row> before = store.rowsOf(userId);
        AssignmentPlan plan = AssignmentPlan.of(
                requested.stream().map(UserAccountWriter::toDomain).toList(),
                store.assignableProfiles(),
                store.branchIds(),
                before);
        if (plan.rows().equals(before)) {
            return store.summary(userId);
        }
        accessChange.requireAdministratorStays(actor.userId(), userId, before, plan.rows());
        Instant now = Instant.now();
        store.replaceRows(userId, plan.rows(), actor.userId(), now);
        Set<Row> all = new HashSet<>(before);
        all.addAll(plan.rows());
        Map<UUID, String> names = store.names(AssignmentText.ids(all));
        events.publishEvent(new UserProfilesChanged(
                Uuid7.next(),
                now,
                actor,
                userId,
                target.data().displayName(),
                UserProfilesChanged.Kind.ASSIGNMENTS,
                reason,
                differences(AssignmentText.byProfile(before, names), AssignmentText.byProfile(plan.rows(), names))));
        return store.summary(userId);
    }

    /** Nombre y correo corregidos. */
    @Transactional
    UserSummary updateData(UUID userId, long expectedVersion, PersonData data, String reason, Actor actor) {
        care.lockFor(actor.userId(), userId, AccountAction.EDIT_DATA);
        Account target = current(userId, expectedVersion);
        if (target.data().equals(data)) {
            return store.summary(userId);
        }
        Instant now = Instant.now();
        store.updateData(userId, data, SearchKey.of(data.displayName(), target.username()), actor.userId(), now);
        List<FieldChange> changes = new ArrayList<>();
        if (!target.data().displayName().equals(data.displayName())) {
            changes.add(new FieldChange("Nombre", target.data().displayName(), data.displayName()));
        }
        if (!Objects.equals(target.data().email(), data.email())) {
            changes.add(new FieldChange("Correo", target.data().email(), data.email()));
        }
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(), now, actor, userId, data.displayName(), UserAccountChanged.Kind.DATA, reason, changes));
        return store.summary(userId);
    }

    private void lock(Actor actor) {
        if (actor.userId() == null) {
            accessChange.lockAsTechnicalTeam();
        } else {
            accessChange.lockAsAdministrator(actor.userId());
        }
    }

    /** Ya con el turno: nadie más pudo cambiarla entre la lectura y el guardado (FR-030). */
    private Account current(UUID userId, long expectedVersion) {
        Account target =
                store.find(userId).orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
        if (target.version() != expectedVersion) {
            throw BusinessException.changedByOther("USER_VERSION_CONFLICT", target.updatedByName(), target.updatedAt());
        }
        return target;
    }

    private static List<FieldChange> differences(Map<String, String> before, Map<String, String> after) {
        Set<String> profiles = new TreeSet<>(before.keySet());
        profiles.addAll(after.keySet());
        return profiles.stream()
                .filter(profile -> !Objects.equals(before.get(profile), after.get(profile)))
                .map(profile -> new FieldChange(profile, before.get(profile), after.get(profile)))
                .toList();
    }

    static Assignment toDomain(AssignmentInput input) {
        return new Assignment(input.profileId(), input.allBranches(), input.branchIds());
    }
}
