package com.techstore.audit.api;

/** Los cambios llegan por eventos. Lo que se rechazó no publica ninguno, así que se registra aquí (FR-037). */
public interface AuditApi {

    /** Se guarda en su propia transacción: la del cambio rechazado ya se deshizo. */
    void recordDenied(DeniedAttempt attempt);
}
