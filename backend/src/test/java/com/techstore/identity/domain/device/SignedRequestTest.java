package com.techstore.identity.domain.device;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.Arrays;
import java.util.Base64;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

/** La firma de una solicitud: cualquier dato cambiado la invalida (CU-08-E14, FR-008, contracts/device-signature.md). */
class SignedRequestTest {

    private static final SignatureExample EXAMPLE = SignatureExample.load();
    private static final DeviceKey KEY = DeviceKey.of(EXAMPLE.publicKey());

    /** Con todos los datos, parámetros y tildes en la dirección. */
    private static final SignedRequest FULL = new SignedRequest(
            "PUT",
            "/mobile/sales/7?q=tel%C3%A9fono&limit=20",
            "1803222000",
            "ABEiM0RVZneImaq7zN3u_w",
            bytes("{\"note\":\"Señal\"}"),
            "Bearer token-de-lucia",
            "01940000-0000-7000-8000-000000000900",
            "\"3\"",
            "application/json; charset=utf-8");

    @Test
    void theExampleOfTheContractIsAccepted() {
        SignedRequest example = example();

        assertThat(new String(example.text(KEY), StandardCharsets.UTF_8)).isEqualTo(EXAMPLE.signedText());
        assertThat(example.isSignedBy(KEY, EXAMPLE.signature())).isTrue();
    }

    @Test
    void theTextHasElevenLinesInTheOrderOfTheContract() {
        assertThat(new String(FULL.text(KEY), StandardCharsets.UTF_8).split("\n", -1))
                .containsExactly(
                        "TECHSTORE-EQUIPO-1",
                        KEY.id(),
                        "PUT",
                        "/mobile/sales/7?q=tel%C3%A9fono&limit=20",
                        "1803222000",
                        "ABEiM0RVZneImaq7zN3u_w",
                        "2af8596162b1fc9bf9036e2bfc2a35be07dec093f42cda8ceeded50d0138ce74",
                        "f9247a9d123420369b7ce2e372e5ebc18118dc2601102aafebac909fcc1c6af4",
                        "01940000-0000-7000-8000-000000000900",
                        "\"3\"",
                        "application/json; charset=utf-8");
    }

    static Stream<Arguments> CU08_E14_changes() {
        return Stream.of(
                Arguments.of("método", change(FULL, 0, "POST")),
                Arguments.of("dirección", change(FULL, 1, "/mobile/sales/8?q=tel%C3%A9fono&limit=20")),
                Arguments.of("un parámetro", change(FULL, 1, "/mobile/sales/7?q=tel%C3%A9fono&limit=21")),
                Arguments.of("sin parámetros", change(FULL, 1, "/mobile/sales/7")),
                Arguments.of("hora", change(FULL, 2, "1803222001")),
                Arguments.of("número", change(FULL, 3, "BBEiM0RVZneImaq7zN3u_w")),
                Arguments.of("cuerpo", withBody(FULL, "{\"note\":\"Senal\"}")),
                Arguments.of("sin cuerpo", withBody(FULL, "")),
                Arguments.of("token", change(FULL, 4, "Bearer token-de-otra")),
                Arguments.of("sin token", change(FULL, 4, null)),
                Arguments.of("Idempotency-Key", change(FULL, 5, "01940000-0000-7000-8000-000000000901")),
                Arguments.of("sin Idempotency-Key", change(FULL, 5, null)),
                Arguments.of("If-Match", change(FULL, 6, "\"4\"")),
                Arguments.of("sin If-Match", change(FULL, 6, null)),
                Arguments.of("tipo de contenido", change(FULL, 7, "text/plain; charset=utf-8")),
                Arguments.of("charset del tipo de contenido", change(FULL, 7, "application/json; charset=latin1")),
                Arguments.of("sin tipo de contenido", change(FULL, 7, null)));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("CU08_E14_changes")
    void CU08_E14_anyChangeInvalidatesTheSignature(String what, SignedRequest changed) throws GeneralSecurityException {
        KeyPair pair = generate();
        DeviceKey key = DeviceKey.of(pair.getPublic().getEncoded());
        String signature = sign(pair, FULL);

        assertThat(FULL.isSignedBy(key, signature)).isTrue();
        assertThat(changed.isSignedBy(key, signature)).as(what).isFalse();
    }

    /** Agregar lo que el equipo no firmó también es alterarla. */
    @Test
    void CU08_E14_addingATokenOrAHeaderToTheExampleInvalidatesIt() {
        for (int field : new int[] {4, 5, 6, 7}) {
            assertThat(change(example(), field, "algo").isSignedBy(KEY, EXAMPLE.signature()))
                    .as("dato %s", field)
                    .isFalse();
        }
    }

    /** «-» es la marca de «no va»: quien la mande como valor no puede hacerla pasar por la ausencia. */
    @Test
    void CU08_E14_aDashIsNotTheSameAsNothing() throws GeneralSecurityException {
        KeyPair pair = generate();
        DeviceKey key = DeviceKey.of(pair.getPublic().getEncoded());
        for (int field : new int[] {4, 5, 6, 7}) {
            SignedRequest absent = change(FULL, field, null);
            String signature = sign(pair, absent);

            assertThat(absent.isSignedBy(key, signature))
                    .as("sin el dato %s", field)
                    .isTrue();
            assertThat(change(FULL, field, "-").isSignedBy(key, signature))
                    .as("dato %s", field)
                    .isFalse();
        }
    }

    /** Quien firma «-» por una cabecera vacía, o al revés, firma otra cosa. */
    @Test
    void CU08_E14_anEmptyHeaderIsNotTheSameAsNothing() throws GeneralSecurityException {
        KeyPair pair = generate();
        DeviceKey key = DeviceKey.of(pair.getPublic().getEncoded());
        for (int field : new int[] {5, 6, 7}) {
            SignedRequest empty = change(FULL, field, "");
            SignedRequest absent = change(FULL, field, null);

            assertThat(empty.isSignedBy(key, sign(pair, empty)))
                    .as("vacío el dato %s", field)
                    .isTrue();
            assertThat(empty.isSignedBy(key, sign(pair, absent)))
                    .as("dato %s", field)
                    .isFalse();
        }
    }

    @Test
    void theSignatureOfAnotherDeviceIsRejected() throws GeneralSecurityException {
        assertThat(FULL.isSignedBy(KEY, sign(generate(), FULL))).isFalse();
    }

    @Test
    void whatIsNotASignatureIsRejectedWithoutFailing() {
        for (String signature : new String[] {null, "", "corta", "$$$", EXAMPLE.signature() + "=", "A".repeat(500)}) {
            assertThat(example().isSignedBy(KEY, signature)).as(signature).isFalse();
        }
    }

    @Test
    void theBodyCannotBeChangedFromOutside() {
        byte[] sent = bytes("hola");
        SignedRequest request = new SignedRequest("POST", "/mobile/x", "1", "n", sent, null, null, null, null);
        sent[0] = 'x';
        request.body()[1] = 'x';

        assertThat(request.body()).isEqualTo(bytes("hola"));
    }

    /** El token vale 5 minutos: no puede quedar en un log al escribir la solicitud. */
    @Test
    void whenPrintedItOnlyShowsWhatWasAskedFor() {
        assertThat(FULL).hasToString("SignedRequest[PUT /mobile/sales/7]");
        assertThat(example()).hasToString("SignedRequest[POST /mobile/devices]");
    }

    private static SignedRequest example() {
        SignatureExample.Request request = EXAMPLE.request();
        return new SignedRequest(
                request.method(),
                request.target(),
                EXAMPLE.timestamp(),
                EXAMPLE.nonce(),
                bytes(request.body()),
                request.authorization(),
                request.idempotencyKey(),
                request.ifMatch(),
                request.contentType());
    }

    private static SignedRequest withBody(SignedRequest from, String body) {
        return new SignedRequest(
                from.method(),
                from.target(),
                from.timestamp(),
                from.nonce(),
                bytes(body),
                from.authorization(),
                from.idempotencyKey(),
                from.ifMatch(),
                from.contentType());
    }

    /** @param field método, dirección, hora, número, token, Idempotency-Key, If-Match o tipo de contenido, en ese orden */
    private static SignedRequest change(SignedRequest from, int field, String value) {
        String[] data = {
            from.method(),
            from.target(),
            from.timestamp(),
            from.nonce(),
            from.authorization(),
            from.idempotencyKey(),
            from.ifMatch(),
            from.contentType()
        };
        String[] changed = Arrays.copyOf(data, data.length);
        changed[field] = value;
        return new SignedRequest(
                changed[0],
                changed[1],
                changed[2],
                changed[3],
                from.body(),
                changed[4],
                changed[5],
                changed[6],
                changed[7]);
    }

    private static KeyPair generate() throws GeneralSecurityException {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        return generator.generateKeyPair();
    }

    private static String sign(KeyPair pair, SignedRequest request) throws GeneralSecurityException {
        Signature signer = Signature.getInstance("SHA256withECDSA");
        signer.initSign(pair.getPrivate());
        signer.update(request.text(DeviceKey.of(pair.getPublic().getEncoded())));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(signer.sign());
    }

    private static byte[] bytes(String text) {
        return text.getBytes(StandardCharsets.UTF_8);
    }
}
