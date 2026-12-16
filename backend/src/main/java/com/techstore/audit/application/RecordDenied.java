package com.techstore.audit.application;

import com.techstore.audit.api.AuditApi;
import com.techstore.audit.api.DeniedAttempt;
import com.techstore.audit.application.port.out.EntryDetail;
import com.techstore.audit.domain.AuditEntry;
import com.techstore.audit.domain.AuditEntry.AuditActor;
import com.techstore.audit.domain.AuditEntry.AuditTarget;
import com.techstore.audit.domain.AuditEntry.Outcome;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RecordDenied implements AuditApi {

    private final AuditWriter writer;
    private final EntryDetail detail;

    RecordDenied(AuditWriter writer, EntryDetail detail) {
        this.writer = writer;
        this.detail = detail;
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordDenied(DeniedAttempt attempt) {
        writer.write(new AuditEntry(
                Uuid7.next(),
                Instant.now(),
                new AuditActor(attempt.actorId(), attempt.actorName(), attempt.channel(), attempt.client()),
                attempt.action(),
                new AuditTarget(attempt.entityType(), attempt.entityId(), null),
                Outcome.DENIED,
                detail.ofDenial(attempt.code()),
                null));
    }
}
