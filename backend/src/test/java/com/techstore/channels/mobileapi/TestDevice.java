package com.techstore.channels.mobileapi;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.stream.Stream;

/**
 * Firma como la app ({@code contracts/device-signature.md}), con su propia clave. Arma el texto por su cuenta: si usara
 * el del servidor, un error en él no se notaría.
 *
 * @param time {@code null} para la hora de cada envío
 * @param nonce {@code null} para uno distinto en cada envío
 */
public record TestDevice(KeyPair pair, Instant time, String nonce) {

    private static final Base64.Encoder BASE64 = Base64.getUrlEncoder().withoutPadding();
    private static final SecureRandom RANDOM = new SecureRandom();

    public static TestDevice create() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
            generator.initialize(new ECGenParameterSpec("secp256r1"));
            return new TestDevice(generator.generateKeyPair(), null, null);
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    /** El mismo equipo con otra hora. */
    public TestDevice at(Instant other) {
        return new TestDevice(pair, other, nonce);
    }

    /** El mismo equipo con un número fijo, para repetirlo. */
    public TestDevice withNonce(String fixed) {
        return new TestDevice(pair, time, fixed);
    }

    public String publicKey() {
        return BASE64.encodeToString(pair.getPublic().getEncoded());
    }

    public String keyId() {
        return BASE64.encodeToString(sha256(pair.getPublic().getEncoded()));
    }

    /**
     * @param target dirección sin servidor, con sus parámetros
     * @param headers las demás cabeceras, de a pares; las que se firman se toman de aquí
     * @return esas cabeceras más la firma, como las recibe {@code HttpProbe}
     */
    public String[] headers(String method, String target, String body, String... headers) {
        return add(headers, "X-Device-Signature", signature(method, target, body, headers));
    }

    /** Como {@link #headers}, más la clave pública: solo al usar un código. */
    public String[] enrollmentHeaders(String method, String target, String body, String... headers) {
        return add(headers(method, target, body, headers), "X-Device-Key", publicKey());
    }

    private String signature(String method, String target, String body, String... headers) {
        String seconds = String.valueOf((time == null ? Instant.now() : time).getEpochSecond());
        String number = nonce == null ? newNonce() : nonce;
        String token = find(headers, "Authorization");
        String text = String.join(
                "\n",
                "TECHSTORE-EQUIPO-1",
                keyId(),
                method,
                target,
                seconds,
                number,
                hex(body),
                token == null ? "-" : hex(token),
                orDash(find(headers, "Idempotency-Key")),
                orDash(find(headers, "If-Match")),
                orDash(find(headers, "Content-Type")));
        return "v=1;k=%s;t=%s;n=%s;s=%s".formatted(keyId(), seconds, number, sign(text));
    }

    private String sign(String text) {
        try {
            Signature signer = Signature.getInstance("SHA256withECDSA");
            signer.initSign(pair.getPrivate());
            signer.update(text.getBytes(StandardCharsets.UTF_8));
            return BASE64.encodeToString(signer.sign());
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private static String newNonce() {
        byte[] number = new byte[16];
        RANDOM.nextBytes(number);
        return BASE64.encodeToString(number);
    }

    private static String find(String[] headers, String name) {
        for (int i = 0; i < headers.length; i += 2) {
            if (headers[i].equalsIgnoreCase(name)) {
                return headers[i + 1];
            }
        }
        return null;
    }

    private static String[] add(String[] headers, String name, String value) {
        return Stream.concat(Stream.of(headers), Stream.of(name, value)).toArray(String[]::new);
    }

    private static String orDash(String value) {
        return value == null ? "-" : value;
    }

    private static String hex(String text) {
        return HexFormat.of().formatHex(sha256(text.getBytes(StandardCharsets.UTF_8)));
    }

    private static byte[] sha256(byte[] data) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(data);
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
