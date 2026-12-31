package com.techstore.identity.application.port.in.system;

/** Borra los cambios de cuenta ya terminados y los permisos y conteos vencidos (specs/009, data-model.md, «Limpieza»). */
public interface CleanAccountDataUseCase {

    void clean();
}
