package com.techstore.identity.api.events;

import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Lo común a todo cambio de usuarios, perfiles, permisos y equipos. */
public sealed interface AccessEvent permits ProfileChanged, UserProfilesChanged, UserAccountChanged, DeviceChanged {

    /** Quien lo recibe lo usa para no repetir el efecto. */
    UUID eventId();

    Instant occurredAt();

    Actor actor();

    /** Motivo que escribió la persona, o {@code null}. */
    String reason();

    List<FieldChange> changes();
}
