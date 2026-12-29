package com.techstore.identity.domain.device;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.domain.user.PasswordWords;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.junit.jupiter.api.Test;

/** Las tres palabras de un equipo salen de la posición en la lista: moverlas cambia las que ya se mostraron. */
class DeviceWordsTest {

    private static final PasswordWords WORDS = PasswordWords.load();

    @Test
    void FR_005_theOrderOfTheListDoesNotChange() throws NoSuchAlgorithmException {
        byte[] list = String.join("\n", WORDS.words()).getBytes(StandardCharsets.UTF_8);

        assertThat(HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(list)))
                .as("si hay equipos por aprobar, cambiar la lista cambia sus palabras (contracts/device-signature.md)")
                .isEqualTo("0ea44dc69b86ea2f4da7e06cec2f789a7800ed1ac71b940eb823c7674beb6b56");
    }

    @Test
    void aPositionCountsFromZero() {
        assertThat(WORDS.at(0)).isEqualTo(WORDS.words().getFirst());
        assertThat(WORDS.at(2047)).isEqualTo(WORDS.words().getLast());
    }
}
