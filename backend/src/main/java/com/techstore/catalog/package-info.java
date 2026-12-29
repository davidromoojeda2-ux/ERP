/** Productos con sus variantes, categorías, marcas, fotos y garantías (specs/004). */
@ApplicationModule(
        displayName = "Catalog",
        allowedDependencies = {"shared", "identity::api", "pricing::api"})
package com.techstore.catalog;

import org.springframework.modulith.ApplicationModule;
