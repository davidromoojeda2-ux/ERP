package com.techstore.identity.api;

/**
 * Perfiles que trae el sistema (FR-006). Solo sirve para decir a cuáles llega un permiso de fábrica: ninguna regla
 * pregunta por el perfil de una persona (ADR-014).
 */
public enum InitialProfile {
    ADMIN,
    GERENTE,
    SUPERVISOR,
    CAJERO,
    VENDEDOR,
    ALMACENERO,
    TECNICO,
    COMPRADOR,
    CONTADOR,
    RRHH,
    AUDITOR,
    MARKETING
}
