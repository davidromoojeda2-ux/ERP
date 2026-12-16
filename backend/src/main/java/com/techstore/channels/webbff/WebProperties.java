package com.techstore.channels.webbff;

import com.techstore.shared.config.ServerSecret;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Direcciones públicas de la web y del realm. Son fijas: no dependen de lo que envíe el navegador.
 *
 * @param url dirección de la web, sin barra final
 * @param issuer dirección del realm de Keycloak
 * @param clientSecret secreto del cliente {@code techstore-web}
 */
@ConfigurationProperties("techstore.web")
record WebProperties(String url, String issuer, String clientSecret) {

    static final String CLIENT_ID = "techstore-web";
    static final String LOGIN_PATH = "/oauth2/authorization/keycloak";

    WebProperties {
        Objects.requireNonNull(url, "Falta techstore.web.url");
        Objects.requireNonNull(issuer, "Falta techstore.web.issuer");
        ServerSecret.requirePresent("TECHSTORE_WEB_CLIENT_SECRET", clientSecret);
    }

    String keycloak(String endpoint) {
        return issuer + "/protocol/openid-connect/" + endpoint;
    }

    /** Dirección que cierra la sesión de Keycloak y vuelve a {@code path} de la web. */
    String endSession(String path) {
        return keycloak("logout") + "?client_id=" + CLIENT_ID + "&post_logout_redirect_uri="
                + URLEncoder.encode(url + path, StandardCharsets.UTF_8);
    }

    String loginError(String code) {
        return url + "/ingreso?error=" + code;
    }

    /** Sin el secreto, por si alguien lo escribe en un registro. */
    @Override
    public String toString() {
        return "WebProperties[url=" + url + ", issuer=" + issuer + "]";
    }
}
