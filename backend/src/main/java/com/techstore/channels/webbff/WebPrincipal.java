package com.techstore.channels.webbff;

import org.springframework.security.core.AuthenticatedPrincipal;

/** Quien tiene la sesión web: solo su identificador de Keycloak. El resto se lee de la base en cada solicitud. */
record WebPrincipal(String sub) implements AuthenticatedPrincipal {

    @Override
    public String getName() {
        return sub;
    }
}
