package com.techstore.identity.application.port.in.system;

/** Borra las contraseñas temporales vencidas de quien todavía no creó la suya (research R13, FR-021). */
public interface ExpireTemporaryPasswordsUseCase {

    /** @return cuántas venció */
    int expireDue();
}
