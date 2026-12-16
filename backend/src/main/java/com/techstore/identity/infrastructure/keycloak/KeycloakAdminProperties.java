package com.techstore.identity.infrastructure.keycloak;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Acceso del servidor a las cuentas de Keycloak. Sin él, el servidor no arranca.
 *
 * @param secret secreto del cliente {@code techstore-identity}
 */
@ConfigurationProperties("techstore.keycloak-admin")
record KeycloakAdminProperties(String secret) {

    private static final int MIN_LENGTH = 32;

    KeycloakAdminProperties {
        if (secret == null || secret.strip().length() < MIN_LENGTH) {
            throw new IllegalStateException("TECHSTORE_KEYCLOAK_ADMIN_SECRET falta o tiene menos de 32 caracteres");
        }
    }

    /** Sin el secreto, por si alguien lo escribe en un registro. */
    @Override
    public String toString() {
        return "KeycloakAdminProperties[]";
    }
}
