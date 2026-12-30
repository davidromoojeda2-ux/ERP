package com.techstore.identity.application.port.in.system;

/** Borra lo que ya no protege nada: números de un solo uso, sesiones y frenos vencidos (data-model.md, «Limpieza»). */
public interface CleanDeviceDataUseCase {

    void clean();
}
