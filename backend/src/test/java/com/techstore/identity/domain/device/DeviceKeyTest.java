package com.techstore.identity.domain.device;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import com.techstore.identity.domain.user.PasswordWords;
import java.security.GeneralSecurityException;
import java.security.KeyPairGenerator;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

/** La clave de un equipo, su huella y sus tres palabras (FR-005 y FR-006, contracts/device-signature.md). */
class DeviceKeyTest {

    private static final PasswordWords WORDS = PasswordWords.load();
    private static final SignatureExample EXAMPLE = SignatureExample.load();

    @Test
    void FR_005_theKeyOfTheExampleHasItsPrintAndItsThreeWords() {
        DeviceKey key = DeviceKey.of(EXAMPLE.publicKey());

        assertThat(key.id()).isEqualTo(EXAMPLE.keyId());
        assertThat(key.words(WORDS)).containsExactlyElementsOf(EXAMPLE.words());
    }

    @Test
    void FR_032_writtenByMistakeItSaysNothing() {
        assertThat(DeviceKey.of(EXAMPLE.publicKey())).hasToString("DeviceKey[]");
    }

    @Test
    void FR_005_anotherDeviceShowsOtherWords() throws GeneralSecurityException {
        DeviceKey other = DeviceKey.of(generate("EC", "secp256r1"));

        assertThat(other.id()).hasSize(43).isNotEqualTo(EXAMPLE.keyId());
        assertThat(other.words(WORDS)).hasSize(3).isNotEqualTo(EXAMPLE.words());
    }

    @Test
    void theKeyThatWasSavedIsTheOneThatArrived() {
        DeviceKey key = DeviceKey.of(EXAMPLE.publicKey());

        assertThat(key.encoded()).hasSize(91);
        assertThat(DeviceKey.of(key.encoded())).isEqualTo(key).hasSameHashCodeAs(key);
    }

    @Test
    void FR_006_onlyAP256KeyIsAccepted() throws GeneralSecurityException {
        for (String curve : new String[] {"secp384r1", "secp521r1"}) {
            byte[] key = generate("EC", curve);
            assertThatIllegalArgumentException().as(curve).isThrownBy(() -> DeviceKey.of(key));
        }
        byte[] ed25519 = generate("Ed25519", null);
        assertThatIllegalArgumentException().isThrownBy(() -> DeviceKey.of(ed25519));
        byte[] rsa = generate("RSA", null);
        assertThatIllegalArgumentException().isThrownBy(() -> DeviceKey.of(rsa));
    }

    /** Un punto fuera de la curva no es la clave de nadie. */
    @Test
    void FR_006_aPointOutsideTheCurveIsNotAKey() {
        byte[] key = DeviceKey.of(EXAMPLE.publicKey()).encoded();
        key[90] ^= 1;

        assertThatIllegalArgumentException().isThrownBy(() -> DeviceKey.of(key));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "corta", "no es base64 $$", "AAAA"})
    void rejectsWhatIsNotAKey(String text) {
        assertThatIllegalArgumentException().isThrownBy(() -> DeviceKey.of(text));
    }

    /** Cada clave tiene una sola forma de escribirse: con otra, su huella sería distinta. */
    @Test
    void rejectsAnotherWayOfWritingTheSameKey() {
        byte[] key = DeviceKey.of(EXAMPLE.publicKey()).encoded();
        byte[] longer = java.util.Arrays.copyOf(key, 92);

        assertThatIllegalArgumentException().isThrownBy(() -> DeviceKey.of(longer));
        assertThatIllegalArgumentException().isThrownBy(() -> DeviceKey.of(EXAMPLE.publicKey() + "=="));
        assertThatIllegalArgumentException()
                .isThrownBy(() -> DeviceKey.of(Base64.getEncoder().encodeToString(key)));
    }

    private static byte[] generate(String algorithm, String curve) throws GeneralSecurityException {
        KeyPairGenerator generator = KeyPairGenerator.getInstance(algorithm);
        if (curve != null) {
            generator.initialize(new ECGenParameterSpec(curve));
        }
        return generator.generateKeyPair().getPublic().getEncoded();
    }
}
