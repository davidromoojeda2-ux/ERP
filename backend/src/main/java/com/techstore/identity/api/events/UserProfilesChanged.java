package com.techstore.identity.api.events;

import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Cambiaron los perfiles o la designación de una persona ({@code contracts/events/user-profiles-changed.json}). */
public record UserProfilesChanged(
        UUID eventId,
        Instant occurredAt,
        Actor actor,
        UUID userId,
        String userName,
        Kind kind,
        String reason,
        List<FieldChange> changes)
        implements AccessEvent {

    public UserProfilesChanged {
        changes = List.copyOf(changes);
    }

    /** Qué cambió. */
    public enum Kind {
        ASSIGNMENTS,
        DELEGATED,
        DELEGATION_REVOKED
    }
}
