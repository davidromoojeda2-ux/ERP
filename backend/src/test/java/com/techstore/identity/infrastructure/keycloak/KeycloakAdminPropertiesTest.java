package com.techstore.identity.infrastructure.keycloak;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class KeycloakAdminPropertiesTest {

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "                                        ", "corto"})
    void theServerDoesNotStartWithoutASecret(String secret) {
        assertThatIllegalStateException()
                .isThrownBy(() -> new KeycloakAdminProperties(null, secret))
                .withMessageContaining("TECHSTORE_KEYCLOAK_ADMIN_SECRET");
    }

    @Test
    void theSecretIsNeverWritten() {
        assertThat(new KeycloakAdminProperties(null, "x".repeat(32))).hasToString("KeycloakAdminProperties[]");
    }
}
