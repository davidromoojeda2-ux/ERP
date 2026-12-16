/** Registro de cambios e intentos rechazados que no se puede alterar (docs/02 §3.1, specs/007 research R8). */
@ApplicationModule(
        displayName = "Audit",
        allowedDependencies = {"shared", "identity::api", "identity::events"})
package com.techstore.audit;

import org.springframework.modulith.ApplicationModule;
