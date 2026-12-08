package com.techstore.architecture;

import com.tngtech.archunit.core.domain.JavaClass;
import java.util.Optional;

/** Módulo y capa de una clase según su paquete: {@code <raíz>.<módulo>.<capa>.<resto>}. */
record CodeLocation(String module, String layer, String rest) {

    static Optional<CodeLocation> of(JavaClass type, String root) {
        String name = type.getBaseComponentType().getPackageName();
        if (!name.startsWith(root + ".")) {
            return Optional.empty();
        }
        String[] parts = name.substring(root.length() + 1).split("\\.", 3);
        return Optional.of(
                new CodeLocation(parts[0], parts.length > 1 ? parts[1] : "", parts.length > 2 ? parts[2] : ""));
    }

    boolean in(String expectedLayer) {
        return layer.equals(expectedLayer);
    }

    boolean restIn(String... prefixes) {
        for (String prefix : prefixes) {
            if (rest.equals(prefix) || rest.startsWith(prefix + ".")) {
                return true;
            }
        }
        return false;
    }
}
