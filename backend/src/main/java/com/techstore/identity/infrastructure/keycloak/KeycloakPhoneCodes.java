package com.techstore.identity.infrastructure.keycloak;

import com.techstore.identity.application.port.out.PhoneCodes;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

/**
 * Pregunta con {@code techstore-code-check}, cuyo flujo solo mira usuario y código (specs/009, R21). Ese cliente no tiene
 * alcances: sus tokens no abren ninguna API, y la sesión que crea se cierra en el momento.
 */
@Component
class KeycloakPhoneCodes implements PhoneCodes {

    private static final Logger LOG = LoggerFactory.getLogger(KeycloakPhoneCodes.class);
    private static final String CLIENT_ID = "techstore-code-check";

    private final RestClient http = KeycloakRealm.http();
    private final KeycloakRealm realm;
    private final KeycloakAdminProperties properties;

    KeycloakPhoneCodes(@Value("${techstore.web.issuer}") String issuer, KeycloakAdminProperties properties) {
        this.realm = KeycloakRealm.of(issuer, properties);
        this.properties = properties;
    }

    @Override
    public boolean isValid(String username, String code) {
        MultiValueMap<String, String> form = client();
        form.add("grant_type", "password");
        form.add("username", username);
        form.add("totp", code);
        try {
            JsonNode tokens = post("/token", form).body(JsonNode.class);
            close(tokens);
            return true;
        } catch (HttpClientErrorException.BadRequest | HttpClientErrorException.Unauthorized rejected) {
            // Un secreto equivocado también responde con error, pero no dice nada del código
            JsonNode answer = rejected.getResponseBodyAs(JsonNode.class);
            if (answer != null && "invalid_grant".equals(answer.path("error").asString(""))) {
                return false;
            }
            throw unavailable(rejected);
        } catch (RestClientException failure) {
            throw unavailable(failure);
        }
    }

    /** Si no se pudo cerrar, el código ya sirvió igual: esa sesión no abre nada y vence sola. */
    private void close(JsonNode tokens) {
        MultiValueMap<String, String> form = client();
        form.add(
                "refresh_token",
                tokens == null ? "" : tokens.path("refresh_token").asString(""));
        try {
            post("/logout", form).toBodilessEntity();
        } catch (RestClientException failure) {
            LOG.warn(
                    "No se cerró la sesión de una comprobación de código: {}",
                    failure.getClass().getSimpleName());
        }
    }

    private MultiValueMap<String, String> client() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", CLIENT_ID);
        form.add("client_secret", properties.codeCheckSecret());
        return form;
    }

    private RestClient.ResponseSpec post(String endpoint, MultiValueMap<String, String> form) {
        return http.post()
                .uri(realm.openid() + endpoint)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve();
    }

    private static BusinessException unavailable(RestClientException cause) {
        BusinessException failure = new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE");
        failure.initCause(cause);
        return failure;
    }
}
