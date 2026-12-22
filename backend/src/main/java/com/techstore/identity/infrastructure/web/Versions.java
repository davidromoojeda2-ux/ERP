package com.techstore.identity.infrastructure.web;

/** La versión que vio la persona, de la cabecera {@code If-Match} (research R6, FR-030). */
final class Versions {

    /** Nunca coincide con una versión guardada: responde como si otra persona hubiera cambiado los datos. */
    static final long UNKNOWN = -1L;

    private Versions() {}

    /** Acepta {@code "5"}, {@code W/"5"} y {@code 5}. */
    static long parse(String ifMatch) {
        String value = ifMatch.trim();
        if (value.startsWith("W/")) {
            value = value.substring(2);
        }
        value = value.replace("\"", "");
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException wrong) {
            return UNKNOWN;
        }
    }
}
