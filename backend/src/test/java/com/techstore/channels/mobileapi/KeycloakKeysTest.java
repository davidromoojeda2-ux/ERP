package com.techstore.channels.mobileapi;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import com.sun.net.httpserver.HttpServer;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.H1Data;
import java.io.IOException;
import java.math.BigInteger;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.security.interfaces.RSAPublicKey;
import java.util.Arrays;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

/** Cómo pide el servidor las claves de Keycloak. Aquí Keycloak es un servidor mínimo que cuenta las consultas. */
class KeycloakKeysTest {

    private final AtomicInteger requests = new AtomicInteger();
    private HttpServer keycloak;
    private TestTokens tokens;
    private JwtDecoder decoder;

    @BeforeEach
    void start() throws IOException {
        byte[] keys = keys();
        keycloak = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        keycloak.createContext("/realms/techstore/protocol/openid-connect/certs", exchange -> {
            requests.incrementAndGet();
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, keys.length);
            exchange.getResponseBody().write(keys);
            exchange.close();
        });
        keycloak.start();
        String issuer = "http://localhost:" + keycloak.getAddress().getPort() + "/realms/techstore";
        tokens = new TestTokens(issuer);
        decoder = new MobileSecurityConfig().appTokens(issuer);
    }

    @AfterEach
    void stop() {
        keycloak.stop(0);
    }

    private static byte[] keys() {
        RSAPublicKey key = (RSAPublicKey) KeycloakTestConfig.SIGNING_KEY.getPublic();
        return "{\"keys\":[{\"kty\":\"RSA\",\"use\":\"sig\",\"alg\":\"RS256\",\"kid\":\"%s\",\"n\":\"%s\",\"e\":\"%s\"}]}"
                .formatted(TestTokens.KEY_ID, number(key.getModulus()), number(key.getPublicExponent()))
                .getBytes(StandardCharsets.UTF_8);
    }

    private static String number(BigInteger value) {
        byte[] bytes = value.toByteArray();
        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes[0] == 0 ? Arrays.copyOfRange(bytes, 1, bytes.length) : bytes);
    }

    @Test
    void theKeysAreNotRequestedForEachToken() {
        for (int i = 0; i < 5; i++) {
            decoder.decode(tokens.valid(H1Data.ANA));
        }

        assertThat(requests).hasValue(1);
    }

    @Test
    void H1_E18_tokensWithInventedKeysAreRejectedWithoutFloodingKeycloak() {
        decoder.decode(tokens.valid(H1Data.ANA));

        for (int i = 0; i < 10; i++) {
            String invented = tokens.signed(KeycloakTestConfig.rsaKey(), "inventada-" + i, H1Data.ANA, c -> {});
            assertThat(catchThrowable(() -> decoder.decode(invented))).isInstanceOf(BadJwtException.class);
        }

        assertThat(requests).hasValueLessThanOrEqualTo(3);
        assertThat(decoder.decode(tokens.valid(H1Data.ANA)).getSubject()).isEqualTo(H1Data.ANA.toString());
    }

    /** ADR-004: una caída breve de Keycloak no corta a quien tiene un token vigente. */
    @Test
    void theKnownKeysStillDecideWhileKeycloakIsDown() {
        decoder.decode(tokens.valid(H1Data.ANA));
        keycloak.stop(0);

        String invented = tokens.signed(KeycloakTestConfig.rsaKey(), "inventada", H1Data.ANA, c -> {});
        assertThat(catchThrowable(() -> decoder.decode(invented))).isInstanceOf(BadJwtException.class);
        assertThat(decoder.decode(tokens.valid(H1Data.ANA)).getSubject()).isEqualTo(H1Data.ANA.toString());
    }

    /** Sin las claves no se sabe si el token vale: es una falla del servidor y la app no debe cerrar la sesión. */
    @Test
    void whenKeycloakIsDownTheTokenIsNotCalledInvalid() {
        keycloak.stop(0);

        for (int i = 0; i < 4; i++) {
            assertThat(catchThrowable(() -> decoder.decode(tokens.valid(H1Data.ANA))))
                    .isInstanceOf(JwtException.class)
                    .isNotInstanceOf(BadJwtException.class);
        }
    }
}
