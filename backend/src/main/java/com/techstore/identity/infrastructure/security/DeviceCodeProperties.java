package com.techstore.identity.infrastructure.security;

import com.techstore.shared.config.ServerSecret;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Clave con la que se resumen los códigos de registro. Sin ella, el servidor no arranca (specs/009, research R5).
 *
 * @param key va fuera de la base: con una copia no se pueden probar todos los códigos
 */
@ConfigurationProperties("techstore.device-code")
record DeviceCodeProperties(String key) {

    DeviceCodeProperties {
        ServerSecret.requireStrong("TECHSTORE_DEVICE_CODE_KEY", key);
    }

    /** Sin la clave, por si alguien lo escribe en un registro. */
    @Override
    public String toString() {
        return "DeviceCodeProperties[]";
    }
}
