package com.techstore.identity.infrastructure.keycloak;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Instant;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Códigos TOTP de 6 dígitos cada 30 segundos (RFC 6238, FR-026), como los calcula una app del celular. */
public final class TotpCodes {

    private static final int PERIOD_SECONDS = 30;
    private static final int MODULUS = 1_000_000;

    private TotpCodes() {}

    /** Código vigente para el secreto crudo que Keycloak entrega en {@code totpSecret} o guarda en {@code secretData}. */
    public static String at(String rawSecret, Instant instant) {
        return at(rawSecret.getBytes(StandardCharsets.UTF_8), instant.getEpochSecond() / PERIOD_SECONDS);
    }

    public static String now(String rawSecret) {
        return at(rawSecret, Instant.now());
    }

    /** Código que seguro no coincide con el actual ni con las ventanas vecinas. */
    public static String wrong(String rawSecret) {
        Instant now = Instant.now();
        String current = at(rawSecret, now);
        String previous = at(rawSecret, now.minusSeconds(PERIOD_SECONDS));
        String next = at(rawSecret, now.plusSeconds(PERIOD_SECONDS));
        for (int candidate = 111_111; candidate < MODULUS; candidate += 111_111) {
            String code = "%06d".formatted(candidate);
            if (!code.equals(current) && !code.equals(previous) && !code.equals(next)) {
                return code;
            }
        }
        throw new IllegalStateException("No se encontró un código distinto");
    }

    /** Espera si faltan pocos segundos para que cambie la ventana de 30 s, para probar dos usos del mismo código. */
    public static Instant waitForFreshWindow(long minRemainingSeconds) throws InterruptedException {
        while (true) {
            Instant now = Instant.now();
            long elapsed = now.getEpochSecond() % PERIOD_SECONDS;
            long remaining = PERIOD_SECONDS - elapsed;
            if (remaining >= minRemainingSeconds) {
                return now;
            }
            Thread.sleep((remaining + 1) * 1_000L);
        }
    }

    private static String at(byte[] key, long counter) {
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] hash = mac.doFinal(ByteBuffer.allocate(8).putLong(counter).array());
            int offset = hash[hash.length - 1] & 0x0f;
            int binary = ((hash[offset] & 0x7f) << 24)
                    | ((hash[offset + 1] & 0xff) << 16)
                    | ((hash[offset + 2] & 0xff) << 8)
                    | (hash[offset + 3] & 0xff);
            return "%06d".formatted(binary % MODULUS);
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
