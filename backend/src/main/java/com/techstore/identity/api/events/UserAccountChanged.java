package com.techstore.identity.api.events;

import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Cambió la cuenta de una persona ({@code contracts/events/user-account-changed.json}). */
public record UserAccountChanged(
        UUID eventId,
        Instant occurredAt,
        Actor actor,
        UUID userId,
        String userName,
        Kind kind,
        String reason,
        List<FieldChange> changes)
        implements AccessEvent {

    public UserAccountChanged {
        changes = List.copyOf(changes);
    }

    /** {@code RECOVERED}: lo hizo el equipo técnico desde el servidor. Desde {@code PASSWORD_CHANGED}, la propia persona; un
     * celular conectado sin permiso ({@code PHONE_DISCARDED}) lo quita el sistema. */
    public enum Kind {
        CREATED,
        DATA,
        TEMPORARY_PASSWORD,
        PHONE_REMOVED,
        UNLOCKED,
        SESSIONS_CLOSED,
        DEACTIVATED,
        REACTIVATED,
        RECOVERED,
        PASSWORD_CHANGED,
        PHONE_CONNECTED,
        PHONE_CHANGED,
        PHONE_DISCARDED,
        PHONE_DISCONNECTED
    }
}
