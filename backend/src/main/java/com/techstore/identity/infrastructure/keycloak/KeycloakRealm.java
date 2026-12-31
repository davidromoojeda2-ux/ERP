package com.techstore.identity.infrastructure.keycloak;

import java.time.Duration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * Direcciones del realm para el servidor, y su conexión. Ninguna llamada espera más de 5 s (research R11).
 *
 * @param openid direcciones de ingreso
 * @param admin API de administración
 */
record KeycloakRealm(String openid, String admin) {

    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(2);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(5);

    static KeycloakRealm of(String issuer, KeycloakAdminProperties properties) {
        int realm = issuer.indexOf("/realms/");
        if (realm < 0) {
            throw new IllegalArgumentException("techstore.web.issuer no apunta a un realm de Keycloak");
        }
        String server = properties.url().isEmpty() ? issuer.substring(0, realm) : properties.url();
        String path = issuer.substring(realm);
        return new KeycloakRealm(server + path + "/protocol/openid-connect", server + "/admin" + path);
    }

    static RestClient http() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT);
        factory.setReadTimeout(READ_TIMEOUT);
        return RestClient.builder().requestFactory(factory).build();
    }
}
