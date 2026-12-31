package com.techstore.identity.infrastructure.keycloak;

import com.techstore.identity.application.port.out.ProviderPages;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Direcciones con la acción pedida (specs/009, R17). Al terminar, Keycloak entrega un código que nadie canjea: su clave
 * se descarta aquí mismo, así que tampoco le sirve a quien lo vea.
 */
@Component
class KeycloakPages implements ProviderPages {

    /** Donde el servidor recibe el regreso y lo manda a Mi cuenta. */
    private static final String RETURN_PATH = "/login/oauth2/account";

    private final SecureRandom random = new SecureRandom();
    private final String issuer;
    private final String web;

    KeycloakPages(@Value("${techstore.web.issuer}") String issuer, @Value("${techstore.web.url}") String web) {
        this.issuer = issuer;
        this.web = web;
    }

    @Override
    public URI changePassword() {
        return page("UPDATE_PASSWORD");
    }

    @Override
    public URI connectPhone() {
        return page("CONFIGURE_TOTP");
    }

    private URI page(String action) {
        return UriComponentsBuilder.fromUriString(issuer + "/protocol/openid-connect/auth")
                .queryParam("client_id", "techstore-web-account")
                .queryParam("response_type", "code")
                .queryParam("scope", "openid")
                .queryParam("redirect_uri", "{back}")
                .queryParam("kc_action", action)
                .queryParam("code_challenge_method", "S256")
                .queryParam("code_challenge", challenge())
                .encode()
                .buildAndExpand(web + RETURN_PATH)
                .toUri();
    }

    private String challenge() {
        byte[] verifier = new byte[32];
        random.nextBytes(verifier);
        Base64.Encoder text = Base64.getUrlEncoder().withoutPadding();
        try {
            return text.encodeToString(MessageDigest.getInstance("SHA-256")
                    .digest(text.encodeToString(verifier).getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
