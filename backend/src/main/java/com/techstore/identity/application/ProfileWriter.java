package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.application.port.out.ProfileStore;
import com.techstore.identity.application.port.out.ProfileStore.StoredProfile;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.profile.Profile;
import com.techstore.identity.domain.profile.ProfileContent;
import com.techstore.identity.domain.profile.ProfileDiff;
import com.techstore.identity.domain.profile.ProfileName;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Guarda los cambios de perfiles y publica su evento en la misma transacción (research R8, R9), con un cambio de
 * accesos a la vez (R6). Lo que ya está guardado no se guarda ni se registra de nuevo.
 */
@Service
class ProfileWriter {

    private final ProfileStore store;
    private final GetPermissionCatalog catalogs;
    private final AccessChange accessChange;
    private final ApplicationEventPublisher events;

    ProfileWriter(
            ProfileStore store,
            GetPermissionCatalog catalogs,
            AccessChange accessChange,
            ApplicationEventPublisher events) {
        this.store = store;
        this.catalogs = catalogs;
        this.accessChange = accessChange;
        this.events = events;
    }

    @Transactional
    UUID create(ProfileName name, UUID copyFromId, Actor actor) {
        accessChange.lockAsAdministrator(actor.userId());
        PermissionCatalog catalog = catalogs.execute();
        UUID id = Uuid7.next();
        Profile source = copyFromId == null ? null : source(copyFromId);
        Profile created = source == null ? Profile.empty(id, name) : source.copyAs(id, name, catalog);
        requireFreeName(created);
        Instant now = Instant.now();
        store.insert(created, actor.userId(), now);
        ProfileDiff diff = ProfileDiff.between(ProfileContent.EMPTY, created.content(), catalog);
        List<FieldChange> changes = ProfileText.changes(null, created, diff, catalog);
        if (source != null) {
            changes.add(1, new FieldChange("Copiado de", null, source.name().value()));
        }
        publish(now, actor, created, ProfileChanged.Kind.CREATED, null, changes);
        return id;
    }

    @Transactional
    void edit(UUID profileId, long expectedVersion, ProfileName name, ProfileContent content, Reason reason) {
        accessChange.lockAsAdministrator(reason.actor().userId());
        StoredProfile stored = find(profileId);
        Profile before = stored.profile();
        if (before.name().equals(name) && before.content().equals(content)) {
            return;
        }
        requireVersion(stored, expectedVersion);
        PermissionCatalog catalog = catalogs.execute();
        Profile after = before.edit(name, content, catalog);
        requireFreeName(after);
        Instant now = Instant.now();
        ProfileDiff diff = ProfileDiff.between(before.content(), content, catalog);
        store.update(after, diff, reason.actor().userId(), now);
        publish(
                now,
                reason.actor(),
                after,
                ProfileChanged.Kind.UPDATED,
                reason.text(),
                ProfileText.changes(before, after, diff, catalog));
    }

    @Transactional
    void deactivate(UUID profileId, long expectedVersion, Reason reason) {
        accessChange.lockAsAdministrator(reason.actor().userId());
        StoredProfile stored = find(profileId);
        switchTo(stored, stored.profile().deactivate(), expectedVersion, reason);
    }

    @Transactional
    void activate(UUID profileId, long expectedVersion, Actor actor) {
        accessChange.lockAsAdministrator(actor.userId());
        StoredProfile stored = find(profileId);
        switchTo(stored, stored.profile().activate(), expectedVersion, new Reason(null, actor));
    }

    /** Quién cambia el perfil y por qué. */
    record Reason(String text, Actor actor) {}

    private void switchTo(StoredProfile stored, Profile after, long expectedVersion, Reason reason) {
        if (stored.profile().active() == after.active()) {
            return;
        }
        requireVersion(stored, expectedVersion);
        Instant now = Instant.now();
        store.updateStatus(after, reason.actor().userId(), now);
        publish(
                now,
                reason.actor(),
                after,
                after.active() ? ProfileChanged.Kind.ACTIVATED : ProfileChanged.Kind.DEACTIVATED,
                reason.text(),
                ProfileText.status(after.active()));
    }

    private void publish(
            Instant now,
            Actor actor,
            Profile profile,
            ProfileChanged.Kind kind,
            String reason,
            List<FieldChange> changes) {
        events.publishEvent(new ProfileChanged(
                Uuid7.next(), now, actor, profile.id(), profile.name().value(), kind, reason, changes));
    }

    private StoredProfile find(UUID profileId) {
        return store.find(profileId).orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "PROFILE_NOT_FOUND"));
    }

    private Profile source(UUID copyFromId) {
        return store.find(copyFromId)
                .map(StoredProfile::profile)
                .orElseThrow(() -> BusinessException.invalid(
                        List.of(new FieldError("copyFromId", "INVALID", "Elige un perfil de la lista."))));
    }

    /** Ya con el turno: nadie más pudo crear o renombrar otro entre la revisión y el guardado. */
    private void requireFreeName(Profile profile) {
        if (store.nameTaken(profile.name(), profile.id())) {
            throw new BusinessException(ErrorKind.CONFLICT, "PROFILE_NAME_EXISTS");
        }
    }

    private static void requireVersion(StoredProfile stored, long expectedVersion) {
        if (stored.version() != expectedVersion) {
            throw BusinessException.changedByOther(
                    "PROFILE_VERSION_CONFLICT", stored.updatedByName(), stored.updatedAt());
        }
    }
}
