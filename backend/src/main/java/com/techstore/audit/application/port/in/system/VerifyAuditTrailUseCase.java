package com.techstore.audit.application.port.in.system;

/** Revisa toda la cadena desde el principio. */
public interface VerifyAuditTrailUseCase {

    Review execute();

    /**
     * Resultado de una revisión.
     *
     * @param entries cuántas entradas coinciden desde el principio
     * @param intact si todas coinciden, también el final
     */
    record Review(long entries, boolean intact) {}
}
