package com.techstore.audit.application;

import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase;
import com.techstore.audit.application.port.out.AuditTrail;
import com.techstore.audit.domain.AuditChain;
import com.techstore.audit.domain.ChainHead;
import com.techstore.audit.domain.Seal;
import com.techstore.audit.domain.SealedEntry;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/** Recorre la cadena por partes, para no traer años de registro a la memoria. */
@Service
public class VerifyAuditTrail implements VerifyAuditTrailUseCase {

    private static final int PAGE = 1000;

    private final AuditTrail trail;
    private final AuditChain chain;

    VerifyAuditTrail(AuditTrail trail, Seal seal) {
        this.trail = trail;
        this.chain = new AuditChain(seal);
    }

    /** Todo se lee como estaba al empezar: lo que se agregue mientras tanto se revisa la próxima vez. */
    @Override
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Review execute() {
        ChainHead head = trail.head();
        long seq = 0;
        String hash = ChainHead.NO_HASH;
        List<SealedEntry> page = trail.after(seq, PAGE);
        while (!page.isEmpty()) {
            for (SealedEntry entry : page) {
                if (!chain.follows(seq, hash, entry)) {
                    return new Review(seq, false);
                }
                seq = entry.seq();
                hash = entry.hash();
            }
            page = trail.after(seq, PAGE);
        }
        return new Review(
                seq, chain.isAuthentic(head) && head.seq() == seq && head.hash().equals(hash));
    }
}
