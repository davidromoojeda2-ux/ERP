package com.techstore.channels.mobileapi;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.domain.device.DeviceKey;
import com.techstore.identity.domain.device.SignedRequest;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** El equipo de prueba arma la firma por su cuenta: aquí se comprueba que el servidor la entiende igual. */
class TestDeviceTest {

    private static final String BODY = "{\"note\":\"Señal\"}";
    private static final String TARGET = "/mobile/sales?q=tel%C3%A9fono";

    private final TestDevice device = TestDevice.create();

    @Test
    void theServerAcceptsWhatItSigns() {
        String[] headers = device.headers(
                "POST",
                TARGET,
                BODY,
                "Authorization",
                "Bearer x",
                "Idempotency-Key",
                "abc",
                "If-Match",
                "\"3\"",
                "Content-Type",
                "application/json");

        assertThat(accepted(headers, BODY)).isTrue();
        assertThat(accepted(headers, BODY + " ")).isFalse();
        assertThat(accepted(device.headers("POST", TARGET, ""), "")).isTrue();
    }

    @Test
    void itSendsWhatItWasGivenPlusItsSignature() {
        assertThat(device.headers("GET", TARGET, "", "Accept", "application/json"))
                .hasSize(4)
                .startsWith("Accept", "application/json", "X-Device-Signature");
        assertThat(device.enrollmentHeaders("POST", "/mobile/devices", BODY))
                .hasSize(4)
                .endsWith("X-Device-Key", device.publicKey());
    }

    @Test
    void eachRequestHasItsOwnNumberAndTheCurrentTime() {
        Map<String, String> first = signature(device.headers("GET", TARGET, ""));
        Map<String, String> second = signature(device.headers("GET", TARGET, ""));

        assertThat(first.get("n")).hasSize(22).isNotEqualTo(second.get("n"));
        assertThat(Long.parseLong(first.get("t")))
                .isBetween(
                        Instant.now().minusSeconds(60).getEpochSecond(),
                        Instant.now().getEpochSecond());
    }

    @Test
    void theTimeAndTheNumberCanBeFixed() {
        Instant late = Instant.parse("2027-02-22T15:20:00Z");

        Map<String, String> sent =
                signature(device.at(late).withNonce("ABEiM0RVZneImaq7zN3u_w").headers("GET", TARGET, ""));

        assertThat(sent)
                .containsEntry("v", "1")
                .containsEntry("k", device.keyId())
                .containsEntry("t", String.valueOf(late.getEpochSecond()))
                .containsEntry("n", "ABEiM0RVZneImaq7zN3u_w");
        assertThat(accepted(device.at(late).withNonce("ABEiM0RVZneImaq7zN3u_w").headers("POST", TARGET, BODY), BODY))
                .isTrue();
    }

    @Test
    void eachDeviceHasItsOwnKey() {
        assertThat(DeviceKey.of(device.publicKey()).id()).isEqualTo(device.keyId());
        assertThat(TestDevice.create().keyId()).isNotEqualTo(device.keyId());
    }

    private boolean accepted(String[] headers, String body) {
        Map<String, String> sent = pairs(headers);
        Map<String, String> signature = signature(headers);
        return new SignedRequest(
                        "POST",
                        TARGET,
                        signature.get("t"),
                        signature.get("n"),
                        body.getBytes(StandardCharsets.UTF_8),
                        sent.get("Authorization"),
                        sent.get("Idempotency-Key"),
                        sent.get("If-Match"),
                        sent.get("Content-Type"))
                .isSignedBy(DeviceKey.of(device.publicKey()), signature.get("s"));
    }

    private static Map<String, String> signature(String[] headers) {
        Map<String, String> data = new HashMap<>();
        Arrays.stream(pairs(headers).get("X-Device-Signature").split(";"))
                .map(part -> part.split("=", 2))
                .forEach(part -> data.put(part[0], part[1]));
        return data;
    }

    private static Map<String, String> pairs(String[] headers) {
        Map<String, String> pairs = new HashMap<>();
        for (int i = 0; i < headers.length; i += 2) {
            pairs.put(headers[i], headers[i + 1]);
        }
        return pairs;
    }
}
