package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Quien quita {@code prompt=login} de la dirección no entra con la sesión que otra persona dejó abierta en Keycloak
 * (FR-006).
 */
class RecentLoginValidatorTest {

    private static final Instant NOW = Instant.parse("2026-12-08T15:00:00Z");

    private static boolean rejects(Instant loginAt) {
        Jwt.Builder token = Jwt.withTokenValue("x").header("alg", "RS256").issuedAt(NOW);
        if (loginAt != null) {
            token.claim("auth_time", loginAt);
        }
        return new RecentLoginValidator()
                .validate(token.claim("sub", "x").build())
                .hasErrors();
    }

    @Test
    void FR_006_acceptsOnlyARecentPassword() {
        assertThat(rejects(NOW)).isFalse();
        assertThat(rejects(NOW.minusSeconds(59))).isFalse();
        assertThat(rejects(NOW.minusSeconds(61))).isTrue();
        assertThat(rejects(null)).isTrue();
    }
}
