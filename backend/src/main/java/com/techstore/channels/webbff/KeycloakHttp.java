package com.techstore.channels.webbff;

import java.time.Duration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

/** Conexiones a Keycloak con espera corta: si se cuelga, no ocupa los hilos del servidor. */
final class KeycloakHttp {

    private static final Duration CONNECT = Duration.ofSeconds(2);

    private KeycloakHttp() {}

    static SimpleClientHttpRequestFactory withReadTimeout(Duration read) {
        SimpleClientHttpRequestFactory http = new SimpleClientHttpRequestFactory();
        http.setConnectTimeout(CONNECT);
        http.setReadTimeout(read);
        return http;
    }
}
