package com.techstore.audit.infrastructure.event;

import com.techstore.audit.application.port.in.system.ChangeRecord;
import com.techstore.audit.application.port.in.system.RecordEntryUseCase;
import com.techstore.audit.domain.AuditEntry.AuditActor;
import com.techstore.audit.domain.AuditEntry.AuditTarget;
import com.techstore.audit.domain.Change;
import com.techstore.identity.api.events.AccessEvent;
import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserProfilesChanged;
import java.util.Locale;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/** Guarda en el registro cada cambio de usuarios, perfiles y permisos (FR-037). */
@Component
class IdentityEventsListener {

    private final RecordEntryUseCase recordEntry;

    IdentityEventsListener(RecordEntryUseCase recordEntry) {
        this.recordEntry = recordEntry;
    }

    @ApplicationModuleListener
    void on(ProfileChanged event) {
        save(event, "profile", event.kind(), new AuditTarget("PROFILE", event.profileId(), event.profileName()));
    }

    @ApplicationModuleListener
    void on(UserProfilesChanged event) {
        save(event, "user", event.kind(), new AuditTarget("USER", event.userId(), event.userName()));
    }

    @ApplicationModuleListener
    void on(UserAccountChanged event) {
        save(event, "user", event.kind(), new AuditTarget("USER", event.userId(), event.userName()));
    }

    private void save(AccessEvent event, String entity, Enum<?> kind, AuditTarget target) {
        Actor actor = event.actor();
        recordEntry.execute(new ChangeRecord(
                event.eventId(),
                event.occurredAt(),
                new AuditActor(actor.userId(), actor.name(), actor.channel().name(), actor.client()),
                entity + "." + kind.name().toLowerCase(Locale.ROOT),
                target,
                event.reason(),
                event.changes().stream()
                        .map(change -> new Change(change.field(), change.before(), change.after()))
                        .toList()));
    }
}
