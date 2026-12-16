package com.techstore.audit.application;

import com.techstore.audit.application.port.out.AuditTrail;
import com.techstore.audit.domain.AuditChain;
import com.techstore.audit.domain.AuditEntry;
import com.techstore.audit.domain.ChainHead;
import com.techstore.audit.domain.Seal;
import com.techstore.audit.domain.SealedEntry;
import org.springframework.stereotype.Service;

/** Agrega una entrada al final de la cadena, dentro de la transacción de quien lo llama. */
@Service
class AuditWriter {

    private final AuditTrail trail;
    private final AuditChain chain;

    AuditWriter(AuditTrail trail, Seal seal) {
        this.trail = trail;
        this.chain = new AuditChain(seal);
    }

    void write(AuditEntry entry) {
        ChainHead head = trail.lockHead();
        if (!trail.contains(entry.eventId())) {
            SealedEntry next = chain.append(head, entry);
            trail.append(next, chain.headAt(next));
        }
    }
}
