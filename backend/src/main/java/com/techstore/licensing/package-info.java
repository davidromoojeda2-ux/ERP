/** Paquetes contratados por la instalación (ADR-028, specs/008). */
@ApplicationModule(
        displayName = "Licensing",
        allowedDependencies = {"shared", "identity::api"})
package com.techstore.licensing;

import org.springframework.modulith.ApplicationModule;
