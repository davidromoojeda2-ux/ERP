package com.techstore.identity.application.port.out;

/** Lo único que se guarda de un código: con una copia de la base no se puede averiguar cuál era (research R5). */
public interface CodeSeal {

    /** @param code ya normalizado */
    byte[] of(String code);
}
