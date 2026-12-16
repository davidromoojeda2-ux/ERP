package com.techstore.audit.application.port.out;

import com.techstore.audit.domain.ChainHead;
import com.techstore.audit.domain.SealedEntry;
import java.util.List;
import java.util.UUID;

/** Registro guardado. Solo se agrega: no hay forma de cambiar ni borrar. */
public interface AuditTrail {

    /** Última entrada, bloqueada hasta cerrar la transacción: así no hay saltos ni dos con el mismo lugar. */
    ChainHead lockHead();

    ChainHead head();

    boolean contains(UUID eventId);

    void append(SealedEntry entry, ChainHead newHead);

    /** Hasta {@code limit} entradas después de {@code seq}, en orden. */
    List<SealedEntry> after(long seq, int limit);
}
