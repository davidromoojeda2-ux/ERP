package com.techstore.identity.domain.device;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Lo que un equipo firma de cada solicitud, tal como llegó ({@code contracts/device-signature.md}, versión 1). Si algo
 * cambia en el camino, la firma deja de valer (FR-008). Que la hora sea cercana y el número no se haya usado se revisa
 * aparte.
 *
 * @param target dirección como se envió, sin servidor y con sus parámetros
 * @param timestamp segundos desde 1970, como texto
 * @param nonce número de un solo uso
 * @param body vacío si no hay cuerpo
 * @param authorization {@code null} si no va, como los tres siguientes
 * @param contentType tal como se envió: decide cómo se lee el cuerpo
 */
public record SignedRequest(
        String method,
        String target,
        String timestamp,
        String nonce,
        byte[] body,
        String authorization,
        String idempotencyKey,
        String ifMatch,
        String contentType) {

    private static final String VERSION = "TECHSTORE-EQUIPO-1";

    /** Marca de lo que no va. */
    private static final String ABSENT = "-";

    /** Una firma P-256 en DER ocupa 72 bytes como mucho. */
    private static final int MAX_SIGNATURE = 96;

    public SignedRequest {
        body = body.clone();
    }

    @Override
    public byte[] body() {
        return body.clone();
    }

    /**
     * @param signature en DER y base64url sin relleno, como llega en {@code X-Device-Signature}
     * @return {@code false} también si no es una firma
     */
    public boolean isSignedBy(DeviceKey key, String signature) {
        // Con «-» escrito de verdad, el texto sería el mismo que sin la cabecera
        if (ABSENT.equals(idempotencyKey) || ABSENT.equals(ifMatch) || ABSENT.equals(contentType)) {
            return false;
        }
        if (signature == null || signature.length() > MAX_SIGNATURE || signature.endsWith("=")) {
            return false;
        }
        try {
            return key.verifies(text(key), Base64.getUrlDecoder().decode(signature));
        } catch (IllegalArgumentException notBase64) {
            return false;
        }
    }

    /** Once líneas en UTF-8, sin salto final. Con la huella, la firma no vale para otra clave calculada a partir de ella. */
    byte[] text(DeviceKey key) {
        return String.join(
                        "\n",
                        VERSION,
                        key.id(),
                        method,
                        target,
                        timestamp,
                        nonce,
                        hash(body),
                        authorization == null ? ABSENT : hash(authorization.getBytes(StandardCharsets.UTF_8)),
                        idempotencyKey == null ? ABSENT : idempotencyKey,
                        ifMatch == null ? ABSENT : ifMatch,
                        contentType == null ? ABSENT : contentType)
                .getBytes(StandardCharsets.UTF_8);
    }

    /** Sin el token ni los parámetros, que pueden llevar datos de una persona: así no llegan a un log. */
    @Override
    public String toString() {
        return "SignedRequest[" + method + " " + target.split("\\?", 2)[0] + "]";
    }

    private static String hash(byte[] data) {
        return HexFormat.of().formatHex(Digests.sha256(data));
    }
}
