package com.techstore.audit.domain;

import java.io.Serial;

/**
 * El final del registro no coincide con su sello: alguien lo alteró o el servidor tiene otra clave. Los registros del
 * servidor muestran la clase de un error y no su mensaje, por eso tiene una propia.
 */
public class AlteredTrailException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public AlteredTrailException() {
        super("El final del registro de cambios fue alterado o la clave es otra");
    }
}
