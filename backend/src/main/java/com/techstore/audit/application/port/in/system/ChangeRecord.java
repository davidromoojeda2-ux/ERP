package com.techstore.audit.application.port.in.system;

import com.techstore.audit.domain.AuditEntry.AuditActor;
import com.techstore.audit.domain.AuditEntry.AuditTarget;
import com.techstore.audit.domain.Change;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Un cambio ya hecho, con lo que había antes y lo que quedó. */
public record ChangeRecord(
        UUID eventId,
        Instant at,
        AuditActor actor,
        String action,
        AuditTarget target,
        String reason,
        List<Change> changes) {

    public ChangeRecord {
        changes = List.copyOf(changes);
    }
}
