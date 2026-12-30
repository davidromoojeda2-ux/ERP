package com.techstore.identity.api;

/**
 * Una solicitud firmada por un equipo, tal como llegó ({@code contracts/device-signature.md}).
 *
 * @param signature {@code X-Device-Signature}
 * @param publicKey {@code X-Device-Key}: solo al usar un código
 * @param target dirección como se envió, sin servidor y con sus parámetros
 * @param authorization {@code null} si no va, como los tres siguientes
 */
public record SignedCall(
        String signature,
        String publicKey,
        String method,
        String target,
        byte[] body,
        String authorization,
        String idempotencyKey,
        String ifMatch,
        String contentType) {

    public SignedCall {
        body = body.clone();
    }

    @Override
    public byte[] body() {
        return body.clone();
    }

    /** Sin el código, la clave ni el token: así no llegan a un log. */
    @Override
    public String toString() {
        return "SignedCall[" + method + "]";
    }
}
