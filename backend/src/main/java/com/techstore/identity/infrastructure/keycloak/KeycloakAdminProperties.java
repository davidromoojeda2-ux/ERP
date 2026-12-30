package com.techstore.identity.infrastructure.keycloak;

import com.techstore.shared.config.ServerSecret;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Acceso del servidor a las cuentas de Keycloak. Sin él, el servidor no arranca.
 *
 * @param url dirección interna de Keycloak, para no publicar {@code /admin} en internet (research R11); sin ella se usa la
 *     del ingreso
 * @param secret secreto del cliente {@code techstore-identity}
 * @param codeCheckSecret secreto del cliente {@code techstore-code-check} (specs/009, R21)
 */
@ConfigurationProperties("techstore.keycloak-admin")
record KeycloakAdminProperties(String url, String secret, String codeCheckSecret) {

    KeycloakAdminProperties {
        url = url == null ? "" : url.strip().replaceFirst("/+$", "");
        ServerSecret.requireStrong("TECHSTORE_KEYCLOAK_ADMIN_SECRET", secret);
        ServerSecret.requireStrong("TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET", codeCheckSecret);
    }

    /** Sin el secreto, por si alguien lo escribe en un registro. */
    @Override
    public String toString() {
        return "KeycloakAdminProperties[]";
    }
}
