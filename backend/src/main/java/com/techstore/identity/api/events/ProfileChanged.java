package com.techstore.identity.api.events;

import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Se creó o cambió un perfil ({@code contracts/events/profile-changed.json}). */
public record ProfileChanged(
        UUID eventId,
        Instant occurredAt,
        Actor actor,
        UUID profileId,
        String profileName,
        Kind kind,
        String reason,
        List<FieldChange> changes)
        implements AccessEvent {

    public ProfileChanged {
        changes = List.copyOf(changes);
    }

    /** {@code CATALOG}: llegó o se retiró un módulo o una acción. */
    public enum Kind {
        CREATED,
        UPDATED,
        DEACTIVATED,
        ACTIVATED,
        CATALOG
    }
}
