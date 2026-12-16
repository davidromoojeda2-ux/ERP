package com.techstore.audit.domain;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.UUID;

/**
 * Lo que pasó, antes de entrar a la cadena.
 *
 * @param eventId un evento repetido deja una sola entrada
 * @param detail JSON con lo que cambió o el código del rechazo
 */
public record AuditEntry(
        UUID eventId,
        Instant at,
        AuditActor actor,
        String action,
        AuditTarget target,
        Outcome outcome,
        String detail,
        String reason) {

    public AuditEntry {
        Objects.requireNonNull(eventId);
        Objects.requireNonNull(target);
        Objects.requireNonNull(detail);
        action = fit(action, 60);
        detail = storable(detail);
        reason = fit(reason, 300);
        // PostgreSQL guarda microsegundos: con más precisión, la huella no coincidiría al leerla
        at = at.truncatedTo(ChronoUnit.MICROS);
    }

    /**
     * Lo recorta a lo que entra en la base. El cambio ya se hizo: un texto raro no puede dejarlo sin registrar.
     */
    private static String fit(String text, int max) {
        String clean = storable(text);
        return clean == null || clean.codePointCount(0, clean.length()) <= max
                ? clean
                : clean.substring(0, clean.offsetByCodePoints(0, max));
    }

    /** PostgreSQL no guarda el carácter nulo. */
    private static String storable(String text) {
        return text == null ? null : text.replace('\u0000', '\uFFFD');
    }

    /** Quién fue. {@code id} es {@code null} si fue el sistema o el equipo técnico. */
    public record AuditActor(UUID id, String name, String channel, String client) {

        public AuditActor {
            name = fit(name, 120);
            client = fit(client, 60);
        }
    }

    /** A quién o a qué. Todo {@code null} si un intento rechazado no apuntaba a nadie. */
    public record AuditTarget(String type, UUID id, String label) {

        public AuditTarget {
            label = fit(label, 120);
        }
    }

    /** Si se hizo o se rechazó. */
    public enum Outcome {
        DONE,
        DENIED
    }
}
