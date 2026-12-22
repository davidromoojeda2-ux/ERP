package com.techstore.identity.application.port.out;

/**
 * Un cambio de accesos a la vez (research R6). Se toma dentro de la transacción y se suelta al terminarla. Quien lo
 * toma vuelve a leer los accesos de quien actúa: los de la solicitud pudieron cambiar mientras esperaba.
 */
public interface AccessLock {

    void acquire();
}
