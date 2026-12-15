package com.techstore.channels.webbff;

import java.time.Duration;
import java.time.Instant;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Exige que la contraseña se haya escrito justo antes. Quitar {@code prompt=login} de la dirección no basta para entrar
 * con la sesión que otra persona dejó abierta en Keycloak (FR-006).
 */
class RecentLoginValidator implements OAuth2TokenValidator<Jwt> {

    private static final Duration MAX_AGE = Duration.ofSeconds(60);

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        Instant loginAt = token.getClaimAsInstant("auth_time");
        Instant issuedAt = token.getIssuedAt();
        if (loginAt == null || issuedAt == null || loginAt.isBefore(issuedAt.minus(MAX_AGE))) {
            return OAuth2TokenValidatorResult.failure(
                    new OAuth2Error("login_not_recent", "La contraseña no se escribió ahora", null));
        }
        return OAuth2TokenValidatorResult.success();
    }
}
