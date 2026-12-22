package com.techstore.identity.domain.user;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.stream.Collectors;

/**
 * Lo que pide Elena al crear una cuenta. Su huella distingue un reintento de otro pedido con la misma clave (research
 * R12).
 */
public record UserCreation(Username username, PersonData data, Assignment assignment) {

    /** SHA-256 en hexadecimal; las sucursales en orden para que el orden no cuente. */
    public String fingerprint() {
        String branches =
                assignment.branchIds().stream().map(Object::toString).sorted().collect(Collectors.joining(","));
        String content = String.join(
                "\n",
                username.value(),
                data.displayName(),
                String.valueOf(data.email()),
                String.valueOf(assignment.profileId()),
                String.valueOf(assignment.allBranches()),
                branches);
        try {
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-256").digest(content.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
