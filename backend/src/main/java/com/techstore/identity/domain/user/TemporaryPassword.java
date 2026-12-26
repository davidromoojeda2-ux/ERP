package com.techstore.identity.domain.user;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.random.RandomGenerator;

/**
 * Contraseña que da el sistema: cuatro palabras y un número de dos cifras en un lugar al azar, unos 50 bits (research
 * R13). Se muestra una sola vez y vence a las 24 horas (FR-021). Nunca se guarda ni se escribe en registros.
 */
public final class TemporaryPassword {

    public static final Duration VALIDITY = Duration.ofHours(24);

    private static final int WORDS = 4;

    private final String value;
    private final Instant issuedAt;

    private TemporaryPassword(String value, Instant issuedAt) {
        this.value = value;
        this.issuedAt = issuedAt;
    }

    /**
     * @param random un {@code SecureRandom} en producción
     * @param username no puede aparecer en la contraseña (FR-022)
     */
    public static TemporaryPassword generate(
            PasswordWords words, RandomGenerator random, String username, Instant now) {
        String candidate;
        do {
            candidate = candidate(words.words(), random);
        } while (candidate.contains(username));
        return new TemporaryPassword(candidate, now);
    }

    private static String candidate(List<String> words, RandomGenerator random) {
        List<String> parts = new ArrayList<>(WORDS + 1);
        for (int i = 0; i < WORDS; i++) {
            parts.add(words.get(random.nextInt(words.size())));
        }
        parts.add(random.nextInt(WORDS + 1), String.valueOf(random.nextInt(10, 100)));
        return String.join("-", parts);
    }

    public String value() {
        return value;
    }

    public Instant issuedAt() {
        return issuedAt;
    }

    public Instant expiresAt() {
        return issuedAt.plus(VALIDITY);
    }

    @Override
    public String toString() {
        return "TemporaryPassword[oculta, vence " + expiresAt() + "]";
    }
}
