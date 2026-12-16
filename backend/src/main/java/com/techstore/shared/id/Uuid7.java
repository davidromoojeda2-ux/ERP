package com.techstore.shared.id;

import java.security.SecureRandom;
import java.util.UUID;

/** Identificadores UUIDv7 (RFC 9562): los nuevos quedan después de los anteriores en el índice de la base. */
public final class Uuid7 {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final long VERSION = 0x7000L;
    private static final long VARIANT = 0x8000_0000_0000_0000L;

    private Uuid7() {}

    public static UUID next() {
        long time = System.currentTimeMillis() << 16;
        long high = time | VERSION | RANDOM.nextInt(0x1000);
        long low = VARIANT | (RANDOM.nextLong() >>> 2);
        return new UUID(high, low);
    }
}
