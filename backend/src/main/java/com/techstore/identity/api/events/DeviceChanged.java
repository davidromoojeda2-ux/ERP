package com.techstore.identity.api.events;

import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Se dio un paso con un equipo de la app ({@code contracts/events/device-changed.json}). Nunca lleva su código, su clave
 * ni sus tres palabras (FR-032).
 *
 * @param deviceId el mismo desde que se genera el código
 * @param deviceName nombre y sucursal, como «Caja 3, Centro»
 * @param reason solo al quitarlo
 */
public record DeviceChanged(
        UUID eventId,
        Instant occurredAt,
        Actor actor,
        UUID deviceId,
        String deviceName,
        UUID branchId,
        Kind kind,
        String reason,
        List<FieldChange> changes)
        implements AccessEvent {

    public DeviceChanged {
        changes = List.copyOf(changes);
    }

    /** {@code REGISTERED}: lo hizo el equipo al usar su código, sin una persona. */
    public enum Kind {
        CODE_CREATED,
        CODE_CANCELLED,
        REGISTERED,
        APPROVED,
        REJECTED,
        REMOVED
    }
}
