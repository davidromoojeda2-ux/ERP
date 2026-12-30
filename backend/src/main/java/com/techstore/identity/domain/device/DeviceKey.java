package com.techstore.identity.domain.device;

import com.techstore.identity.domain.user.PasswordWords;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.SignatureException;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECFieldFp;
import java.security.spec.EllipticCurve;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

/**
 * Clave pública de un equipo: P-256, de la que salen su huella y sus tres palabras ({@code contracts/device-signature.md},
 * research R1 y R7). Quien tiene la privada es el equipo; el servidor nunca la ve.
 */
public final class DeviceKey {

    /** Así empieza toda clave P-256 en SPKI con su punto completo. Lo demás no es P-256 o está escrito de otra forma. */
    private static final byte[] P256_PREFIX =
            HexFormat.of().parseHex("3059301306072a8648ce3d020106082a8648ce3d03010703420004");

    private static final int LENGTH = 91;
    private static final int TEXT_LENGTH = 122;

    /** Cada palabra es una de 2 048: once bits. */
    private static final int WORD_BITS = 11;

    private static final int WORD_MASK = (1 << WORD_BITS) - 1;

    private final byte[] encoded;
    private final PublicKey key;
    private final byte[] print;

    private DeviceKey(byte[] encoded) {
        this.encoded = encoded.clone();
        this.key = parse(this.encoded);
        this.print = Digests.sha256(this.encoded);
    }

    /**
     * Como llega en {@code X-Device-Key}.
     *
     * @throws IllegalArgumentException si no es una clave P-256
     */
    public static DeviceKey of(String base64Url) {
        if (base64Url == null || base64Url.length() != TEXT_LENGTH) {
            throw new IllegalArgumentException("La clave del equipo no tiene el largo esperado");
        }
        return new DeviceKey(Base64.getUrlDecoder().decode(base64Url));
    }

    /**
     * Como se guardó.
     *
     * @throws IllegalArgumentException si no es una clave P-256
     */
    public static DeviceKey of(byte[] encoded) {
        return new DeviceKey(encoded);
    }

    private static PublicKey parse(byte[] encoded) {
        if (encoded.length != LENGTH
                || !Arrays.equals(encoded, 0, P256_PREFIX.length, P256_PREFIX, 0, P256_PREFIX.length)) {
            throw new IllegalArgumentException("La clave del equipo no es P-256");
        }
        try {
            ECPublicKey key =
                    (ECPublicKey) KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(encoded));
            requireOnCurve(key);
            return key;
        } catch (GeneralSecurityException invalid) {
            throw new IllegalArgumentException("La clave del equipo no se puede leer", invalid);
        }
    }

    /** Java lee un punto cualquiera: y² = x³ + ax + b se revisa aquí. */
    private static void requireOnCurve(ECPublicKey key) {
        EllipticCurve curve = key.getParams().getCurve();
        BigInteger p = ((ECFieldFp) curve.getField()).getP();
        BigInteger x = key.getW().getAffineX();
        BigInteger y = key.getW().getAffineY();
        BigInteger right = x.pow(2).add(curve.getA()).multiply(x).add(curve.getB());
        if (x.compareTo(p) >= 0
                || y.compareTo(p) >= 0
                || !y.pow(2).subtract(right).mod(p).equals(BigInteger.ZERO)) {
            throw new IllegalArgumentException("La clave del equipo no es un punto de P-256");
        }
    }

    /** Huella: el {@code k} de la firma. */
    public String id() {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(print);
    }

    /** Las que se comparan en la tienda y en la web antes de aprobar (FR-005): los primeros 33 bits de la huella. */
    public List<String> words(PasswordWords list) {
        long bits = ByteBuffer.wrap(print).getLong() >>> (Long.SIZE - 3 * WORD_BITS);
        return List.of(
                list.at((int) (bits >>> (2 * WORD_BITS))),
                list.at((int) (bits >>> WORD_BITS) & WORD_MASK),
                list.at((int) bits & WORD_MASK));
    }

    /** SPKI, como se guarda. */
    public byte[] encoded() {
        return encoded.clone();
    }

    /** @param signature ECDSA con SHA-256, en DER */
    boolean verifies(byte[] text, byte[] signature) {
        try {
            Signature verifier = Signature.getInstance("SHA256withECDSA");
            verifier.initVerify(key);
            verifier.update(text);
            return verifier.verify(signature);
        } catch (SignatureException malformed) {
            return false;
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof DeviceKey that && Arrays.equals(encoded, that.encoded);
    }

    @Override
    public int hashCode() {
        return Arrays.hashCode(encoded);
    }

    /** Sin la huella: de ella salen las tres palabras (FR-032). */
    @Override
    public String toString() {
        return "DeviceKey[]";
    }
}
