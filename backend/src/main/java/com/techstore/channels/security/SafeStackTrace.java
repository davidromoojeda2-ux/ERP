package com.techstore.channels.security;

import java.util.Arrays;
import java.util.stream.Collectors;
import org.slf4j.Logger;

/** Registra dónde falló el código sin el mensaje de la excepción, que puede traer datos personales o credenciales. */
public final class SafeStackTrace {

    private static final int MAX_CAUSES = 5;
    private static final int MAX_FRAMES = 25;

    private SafeStackTrace() {}

    /** Una línea por causa: todas quedan con el código de la solicitud. */
    public static void log(Logger log, Throwable failure) {
        Throwable cause = failure;
        for (int i = 0; cause != null && i < MAX_CAUSES; i++) {
            log.error("{} en {}", cause.getClass().getName(), frames(cause));
            cause = cause.getCause();
        }
    }

    private static String frames(Throwable cause) {
        return Arrays.stream(cause.getStackTrace())
                .limit(MAX_FRAMES)
                .map(StackTraceElement::toString)
                .collect(Collectors.joining(" < "));
    }
}
