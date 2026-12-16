package com.techstore.shared.config;

/** Claves que el servidor necesita para arrancar. Vienen de variables de entorno. */
public final class ServerSecret {

    private static final int MIN_LENGTH = 32;

    private ServerSecret() {}

    /**
     * Si falta la variable, Spring Boot entrega el texto {@code ${VARIABLE}} tal cual: eso también es que falta.
     *
     * @param variable nombre para el mensaje; el valor no se repite
     */
    public static void requirePresent(String variable, String value) {
        if (value == null || value.isBlank() || value.contains("${")) {
            throw new IllegalStateException("Falta " + variable);
        }
    }

    /** Además pide al menos 32 caracteres. */
    public static void requireStrong(String variable, String value) {
        requirePresent(variable, value);
        if (value.strip().length() < MIN_LENGTH) {
            throw new IllegalStateException(variable + " tiene menos de " + MIN_LENGTH + " caracteres");
        }
    }
}
