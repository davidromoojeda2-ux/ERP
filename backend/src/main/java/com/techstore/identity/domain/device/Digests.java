package com.techstore.identity.domain.device;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/** Todo Java trae SHA-256. */
final class Digests {

    private Digests() {}

    static byte[] sha256(byte[] data) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(data);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
