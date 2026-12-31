package com.techstore.identity.application.port.out;

import java.net.URI;

/** Las páginas del proveedor donde la persona escribe su contraseña o conecta su celular (specs/009, R17). */
public interface ProviderPages {

    URI changePassword();

    URI connectPhone();
}
