/** Entrada común: sesión web, token de la app, cadenas de seguridad y errores (ADR-004). */
@ApplicationModule(
        displayName = "Channels",
        allowedDependencies = {"shared", "identity::api", "audit::api"})
package com.techstore.channels;

import org.springframework.modulith.ApplicationModule;
