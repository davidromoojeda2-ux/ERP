package com.techstore.channels.mobileapi;

import com.nimbusds.jose.jwk.JWKMatcher;
import com.nimbusds.jose.jwk.JWKSelector;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.jwk.source.JWKSourceBuilder;
import com.nimbusds.jose.jwk.source.RateLimitReachedException;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jose.util.DefaultResourceRetriever;
import com.techstore.channels.security.ErrorCodes;
import com.techstore.channels.security.SessionCutoffFilter;
import com.techstore.identity.api.LoginDetails;
import com.techstore.identity.api.LoginFacts;
import com.techstore.identity.api.RegisterLogin;
import com.techstore.identity.api.SessionValidity;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.URL;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtAudienceValidator;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;

/** Cadena de la app (ADR-004): solo acepta el token de Keycloak para la app, sin sesión ni cookies. */
@Configuration(proxyBeanMethods = false)
class MobileSecurityConfig {

    /** Va en el código y no en la configuración: así ningún entorno puede olvidarlo (ADR-004, control 1). */
    private static final String AUDIENCE = "techstore-mobile-api";

    private static final int CONNECT_MILLIS = 2_000;
    private static final int READ_MILLIS = 5_000;
    private static final int MAX_BYTES = 50 * 1024;
    private static final Duration BETWEEN_REQUESTS = Duration.ofSeconds(30);

    /** Más que la vida de las claves en memoria (5 min) y la de un token (5 min, más la tolerancia). */
    private static final Duration WITHOUT_KEYCLOAK = Duration.ofMinutes(15);

    private static final JWKSelector ANY_KEY = new JWKSelector(new JWKMatcher.Builder().build());

    @Bean
    @Order(20)
    SecurityFilterChain mobile(
            HttpSecurity http, JwtDecoder appTokens, RegisterLogin registerLogin, SessionValidity sessionValidity) {
        return http.securityMatcher("/mobile/**")
                .authorizeHttpRequests(requests -> requests.anyRequest().authenticated())
                // Del token solo se toma el sub, el sid, auth_time y amr: los roles y scopes de Keycloak no dan
                // permisos
                // (ADR-014)
                .oauth2ResourceServer(app -> app.jwt(token -> token.decoder(appTokens)
                                .jwtAuthenticationConverter(
                                        jwt -> toAuthentication(jwt, registerLogin, sessionValidity)))
                        .authenticationEntryPoint((request, response, failure) ->
                                ErrorCodes.send(request, response, HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED")))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Sin cookies no hay nada que proteger con CSRF
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .addFilterBefore(new SessionCutoffFilter(sessionValidity), AuthorizationFilter.class)
                .build();
    }

    private static JwtAuthenticationToken toAuthentication(
            Jwt jwt, RegisterLogin registerLogin, SessionValidity sessionValidity) {
        UUID sub = UUID.fromString(Objects.requireNonNull(jwt.getSubject()));
        // Sin auth_time no se usa la hora del token: al renovarlo parecería un ingreso nuevo
        Instant authTime = jwt.getClaimAsInstant("auth_time");
        List<String> amr = jwt.getClaimAsStringList("amr");
        boolean otpInToken = amr != null && amr.contains("otp");
        String sid = jwt.getClaimAsString("sid");
        // Un token anterior al corte no se registra ni consulta a Keycloak: SessionCutoffFilter responde 401 (R10, R14)
        boolean strong = sessionValidity.isValid(sub, authTime, sid)
                && registerLogin.register(new LoginFacts(sub, authTime, otpInToken, false, sid));
        List<GrantedAuthority> authorities = strong ? List.of(new SimpleGrantedAuthority("AUTH_STRONG")) : List.of();
        JwtAuthenticationToken login = new JwtAuthenticationToken(jwt, authorities);
        login.setDetails(new LoginDetails("App", sid, authTime));
        return login;
    }

    @Bean
    JwtDecoder appTokens(@Value("${techstore.web.issuer}") String issuer) {
        NimbusJwtDecoder decoder =
                NimbusJwtDecoder.withJwkSource(keycloakKeys(issuer)).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuer),
                new JwtAudienceValidator(AUDIENCE),
                new JwtClaimValidator<>(JwtClaimNames.SUB, Objects::nonNull)));
        return decoder;
    }

    /**
     * Claves de Keycloak, guardadas unos minutos. Un token con una clave desconocida obliga a pedirlas otra vez: el límite
     * evita que una avalancha de tokens falsos se vuelva una avalancha de llamadas a Keycloak.
     */
    private static JWKSource<SecurityContext> keycloakKeys(String issuer) {
        JWKSource<SecurityContext> keys = JWKSourceBuilder.create(
                        url(issuer + "/protocol/openid-connect/certs"),
                        new DefaultResourceRetriever(CONNECT_MILLIS, READ_MILLIS, MAX_BYTES))
                .refreshAheadCache(false)
                .rateLimited(BETWEEN_REQUESTS.toMillis())
                .outageTolerant(WITHOUT_KEYCLOAK.toMillis())
                .build();
        return (selector, context) -> {
            try {
                return keys.get(selector, context);
            } catch (RateLimitReachedException limited) {
                // Si no hay claves, vuelve a fallar. Si las hay, se rechaza: puede ser un token bueno recién rotada
                // la clave, que entra en la siguiente ventana; un 500 por cada token falso sería peor
                keys.get(ANY_KEY, context);
                return List.of();
            }
        };
    }

    private static URL url(String address) {
        try {
            return URI.create(address).toURL();
        } catch (MalformedURLException invalid) {
            throw new IllegalArgumentException("techstore.web.issuer no es una dirección válida", invalid);
        }
    }
}
