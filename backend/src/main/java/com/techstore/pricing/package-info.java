/** Listas de precios, montos y tipo de cambio (specs/004). Solo conoce el id de cada variante. */
@ApplicationModule(
        displayName = "Pricing",
        allowedDependencies = {"shared", "identity::api"})
package com.techstore.pricing;

import org.springframework.modulith.ApplicationModule;
