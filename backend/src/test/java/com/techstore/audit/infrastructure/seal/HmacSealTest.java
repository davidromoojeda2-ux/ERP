package com.techstore.audit.infrastructure.seal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class HmacSealTest {

    private static final String KEY = "k".repeat(32);

    @Test
    void sealsWithTheKey() {
        HmacSeal seal = new HmacSeal(new AuditProperties(KEY));

        // Calculado con otra herramienta: hmac.new(clave, texto, sha256) de Python
        assertThat(seal.of("año")).isEqualTo("028abfdfa6cc10edf36f7f150f74f0addbde0322ffbec18db749c23ab363531e");
        assertThat(new HmacSeal(new AuditProperties(KEY + "x")).of("año")).isNotEqualTo(seal.of("año"));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(
            strings = {"", "corta", "                                        ", "${TECHSTORE_AUDIT_KEY_LARGA_Y_AUSENTE}"
            })
    void doesNotStartWithoutAKey(String key) {
        assertThatIllegalStateException()
                .isThrownBy(() -> new AuditProperties(key))
                .withMessageContaining("TECHSTORE_AUDIT_KEY");
    }

    @Test
    void theKeyIsNeverWritten() {
        assertThat(new AuditProperties(KEY)).asString().doesNotContain(KEY);
    }
}
