package com.techstore.identity.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

/** Lo que se guarda de un código (T025, FR-002, research R5). */
class DeviceCodeSealTest {

    private static final String KEY = "una-clave-de-prueba-con-32-letras-o-mas";

    @Test
    void FR_002_withoutTheKeyTheSavedSealSaysNothingAboutTheCode() {
        byte[] seal = seal(KEY).of("K7M492QX");

        assertThat(seal).hasSize(32).isEqualTo(seal(KEY).of("K7M492QX"));
        assertThat(seal).isNotEqualTo(seal(KEY).of("K7M492QY"));
        assertThat(seal).isNotEqualTo(seal(KEY + "2").of("K7M492QX"));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"corta", "${TECHSTORE_DEVICE_CODE_KEY}"})
    void R5_theServerDoesNotStartWithoutAStrongKey(String key) {
        assertThatIllegalStateException()
                .isThrownBy(() -> new DeviceCodeProperties(key))
                .withMessageContaining("TECHSTORE_DEVICE_CODE_KEY");
        assertThat(new DeviceCodeProperties(KEY)).asString().doesNotContain(KEY);
    }

    private static DeviceCodeSeal seal(String key) {
        return new DeviceCodeSeal(new DeviceCodeProperties(key));
    }
}
