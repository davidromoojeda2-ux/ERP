package com.techstore.identity.application.port.out;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Cuántas veces comprobó cada persona un código, para todas las réplicas (specs/009, R21). */
public interface CodeCheckCount {

    /**
     * Anota una comprobación más, si todavía cabe.
     *
     * @param oldest una ventana que empezó en esa hora o antes ya terminó
     * @return vacío si cupo; si no, cuándo empezó la ventana que está llena
     */
    Optional<Instant> add(UUID userId, int max, Instant now, Instant oldest);
}
