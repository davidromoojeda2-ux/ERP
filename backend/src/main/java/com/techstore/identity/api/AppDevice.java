package com.techstore.identity.api;

import java.security.Principal;
import java.util.UUID;

/**
 * El equipo que demostró tener su clave en esta solicitud.
 *
 * @param id {@code null} si todavía no está registrado
 * @param keyId huella de su clave
 * @param publicKey en base64url, como llega en {@code X-Device-Key}
 */
public record AppDevice(UUID id, String keyId, String publicKey) implements Principal {

    /** Nunca se confunde con una persona: su {@code sub} es un UUID. */
    @Override
    public String getName() {
        return keyId;
    }

    /** Sin la clave ni su huella (FR-032). */
    @Override
    public String toString() {
        return "AppDevice[" + id + "]";
    }
}
