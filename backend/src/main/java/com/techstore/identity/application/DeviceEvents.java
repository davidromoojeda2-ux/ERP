package com.techstore.identity.application;

import com.techstore.identity.api.events.DeviceChanged;
import com.techstore.identity.api.events.DeviceChanged.Kind;
import com.techstore.identity.domain.device.DeviceAssignment;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

/** Cada paso de un equipo queda en el historial, en la misma transacción que lo guarda (FR-012, FR-032). */
@Service
class DeviceEvents {

    private final ApplicationEventPublisher events;

    DeviceEvents(ApplicationEventPublisher events) {
        this.events = events;
    }

    /** @param changes nunca el código, la clave ni las tres palabras */
    void publish(
            Kind kind,
            UUID deviceId,
            DeviceAssignment assignment,
            Actor actor,
            Instant now,
            List<FieldChange> changes) {
        events.publishEvent(new DeviceChanged(
                Uuid7.next(), now, actor, deviceId, assignment.label(), assignment.branchId(), kind, null, changes));
    }
}
