package com.techstore.audit.infrastructure.seal;

import com.techstore.shared.config.ServerSecret;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Clave del registro de cambios. Sin ella, el servidor no arranca.
 *
 * @param key va fuera de la base: quien la altere no puede rehacer las huellas
 */
@ConfigurationProperties("techstore.audit")
record AuditProperties(String key) {

    AuditProperties {
        ServerSecret.requireStrong("TECHSTORE_AUDIT_KEY", key);
    }

    /** Sin la clave, por si alguien lo escribe en un registro. */
    @Override
    public String toString() {
        return "AuditProperties[]";
    }
}
