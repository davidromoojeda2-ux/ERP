package com.techstore.shared.error;

import java.io.Serializable;
import java.util.Objects;

/**
 * Error de un campo: la web y la app lo muestran junto a él (RNF-29).
 *
 * @param field ruta del campo en el cuerpo, por ejemplo {@code limits.discountPct}
 * @param code razón estable, en inglés
 * @param message frase corta para la persona, sin repetir lo que escribió
 */
public record FieldError(String field, String code, String message) implements Serializable {

    public FieldError {
        Objects.requireNonNull(field);
        Objects.requireNonNull(code);
        Objects.requireNonNull(message);
    }
}
