package com.techstore.identity.application.port.out;

import java.time.Instant;

/** Cuándo abrió esta sesión la página de ingreso para cambiar algo de la cuenta (specs/009, data-model.md). */
public interface AccountSteps {

    void opened(Instant now);

    /**
     * Desde cuándo cuentan los cambios para quien pregunta; {@code null} si esta sesión no abrió la página. La app no
     * tiene dónde anotarlo y cuenta los últimos minutos.
     */
    Instant since();
}
