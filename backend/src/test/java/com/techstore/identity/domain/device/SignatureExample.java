package com.techstore.identity.domain.device;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import tools.jackson.databind.json.JsonMapper;

/** El ejemplo comprobado del contrato, el mismo que prueba la app ({@code contracts/examples/device-signature.json}). */
record SignatureExample(
        String name,
        String publicKey,
        String keyId,
        List<String> words,
        Request request,
        String timestamp,
        String nonce,
        String signedText,
        String signature) {

    record Request(
            String method,
            String target,
            String body,
            String authorization,
            String idempotencyKey,
            String ifMatch,
            String contentType) {}

    static SignatureExample load() {
        try {
            String file = Files.readString(Path.of("../contracts/examples/device-signature.json"));
            return new JsonMapper().readValue(file, SignatureExample[].class)[0];
        } catch (IOException missing) {
            throw new UncheckedIOException(missing);
        }
    }
}
