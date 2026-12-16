package com.techstore.audit.domain;

import com.techstore.audit.domain.AuditEntry.AuditActor;
import com.techstore.audit.domain.AuditEntry.AuditTarget;

/**
 * Cadena de entradas (research R8). Cambiar, quitar o agregar una por fuera rompe las huellas que siguen, y quitar el
 * final no coincide con el sello de {@link ChainHead}.
 */
public final class AuditChain {

    private final Seal seal;

    public AuditChain(Seal seal) {
        this.seal = seal;
    }

    /** La entrada que sigue a {@code head}. */
    public SealedEntry append(ChainHead head, AuditEntry entry) {
        if (!isAuthentic(head)) {
            throw new AlteredTrailException();
        }
        long seq = head.seq() + 1;
        String hash = seal.of(text(seq, seal.keyId(), head.hash(), entry));
        return new SealedEntry(seq, entry, seal.keyId(), head.hash(), hash);
    }

    public ChainHead headAt(SealedEntry last) {
        return new ChainHead(last.seq(), last.hash(), sealOfHead(last.seq(), last.hash()));
    }

    public boolean isAuthentic(ChainHead head) {
        return head.seq() == 0
                ? head.equals(ChainHead.EMPTY)
                : sealOfHead(head.seq(), head.hash()).equals(head.seal());
    }

    /** {@code next} es la entrada que va justo después de la que tiene {@code seq} y {@code hash}, sin cambios. */
    public boolean follows(long seq, String hash, SealedEntry next) {
        return next.seq() == seq + 1
                && next.previousHash().equals(hash)
                && next.hash().equals(seal.of(text(next.seq(), next.keyId(), hash, next.entry())));
    }

    private String sealOfHead(long seq, String hash) {
        return seal.of(new Fields().add("head").add(seq).add(hash).toString());
    }

    private static String text(long seq, int keyId, String previousHash, AuditEntry entry) {
        AuditActor actor = entry.actor();
        AuditTarget target = entry.target();
        return new Fields()
                .add("entry")
                .add(seq)
                .add(keyId)
                .add(previousHash)
                .add(entry.eventId())
                .add(entry.at())
                .add(actor.id())
                .add(actor.name())
                .add(actor.channel())
                .add(actor.client())
                .add(entry.action())
                .add(target.type())
                .add(target.id())
                .add(target.label())
                .add(entry.outcome())
                .add(entry.detail())
                .add(entry.reason())
                .toString();
    }

    /** Cada dato lleva su largo, para que mover letras de uno a otro cambie el texto. */
    private static final class Fields {

        private final StringBuilder text = new StringBuilder();

        Fields add(Object value) {
            if (value == null) {
                text.append("-;");
            } else {
                String content = value.toString();
                text.append(content.length()).append(':').append(content).append(';');
            }
            return this;
        }

        @Override
        public String toString() {
            return text.toString();
        }
    }
}
