package com.techstore.channels.mobileapi;

import com.techstore.channels.webbff.KeycloakTestConfig;
import java.security.KeyPair;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/** Tokens como los que Keycloak da a la app, con un solo dato cambiado. */
public final class TestTokens {

    /** Como lo calcula Keycloak. */
    static final String KEY_ID = keyId(KeycloakTestConfig.SIGNING_KEY);

    private final String issuer;

    public TestTokens(String issuer) {
        this.issuer = issuer;
    }

    public String valid(UUID sub) {
        return changed(sub, claims -> {});
    }

    public String changed(UUID sub, Consumer<JwtClaimsSet.Builder> change) {
        return signed(KeycloakTestConfig.SIGNING_KEY, KEY_ID, sub, change);
    }

    private static String keyId(KeyPair key) {
        try {
            return Base64.getUrlEncoder()
                    .withoutPadding()
                    .encodeToString(MessageDigest.getInstance("SHA-256")
                            .digest(key.getPublic().getEncoded()));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    String signed(KeyPair key, String keyId, UUID sub, Consumer<JwtClaimsSet.Builder> change) {
        Instant now = Instant.now();
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(sub.toString())
                .audience(List.of("techstore-mobile-api"))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .claim("azp", "techstore-app");
        change.accept(claims);
        NimbusJwtEncoder encoder = NimbusJwtEncoder.withKeyPair(
                        (RSAPublicKey) key.getPublic(), (RSAPrivateKey) key.getPrivate())
                .jwkPostProcessor(jwk -> jwk.keyID(keyId))
                .build();
        JwsHeader.Builder header = JwsHeader.with(SignatureAlgorithm.RS256).type("JWT");
        return encoder.encode(JwtEncoderParameters.from(header.build(), claims.build()))
                .getTokenValue();
    }
}
