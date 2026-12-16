package com.techstore.audit.application;

import com.techstore.audit.application.port.in.system.ChangeRecord;
import com.techstore.audit.application.port.in.system.RecordEntryUseCase;
import com.techstore.audit.application.port.out.EntryDetail;
import com.techstore.audit.domain.AuditEntry;
import com.techstore.audit.domain.AuditEntry.Outcome;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RecordEntry implements RecordEntryUseCase {

    private final AuditWriter writer;
    private final EntryDetail detail;

    RecordEntry(AuditWriter writer, EntryDetail detail) {
        this.writer = writer;
        this.detail = detail;
    }

    @Override
    @Transactional
    public void execute(ChangeRecord change) {
        writer.write(new AuditEntry(
                change.eventId(),
                change.at(),
                change.actor(),
                change.action(),
                change.target(),
                Outcome.DONE,
                detail.ofChanges(change.changes()),
                change.reason()));
    }
}
