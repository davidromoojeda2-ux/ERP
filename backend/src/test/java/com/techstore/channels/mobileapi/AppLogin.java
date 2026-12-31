package com.techstore.channels.mobileapi;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestBrowser;
import java.net.URLEncoder;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Ingreso de la app en un Keycloak real: código de autorización con PKCE. */
public record AppLogin(String issuer) {

    private static final String CALLBACK = "com.techstore.app:/oauth2redirect";
    private static final String VERIFIER = "v".repeat(64);

    /** Respuesta de Keycloak después de escribir la contraseña. */
    public HttpResponse<String> typePassword(TestBrowser browser, String username) throws Exception {
        return typePassword(browser, username, KeycloakTestConfig.PASSWORD);
    }

    private HttpResponse<String> typePassword(TestBrowser browser, String username, String password) throws Exception {
        String challenge = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(
                        MessageDigest.getInstance("SHA-256").digest(VERIFIER.getBytes(StandardCharsets.US_ASCII)));
        HttpResponse<String> page = browser.get(issuer
                + "/protocol/openid-connect/auth?client_id=techstore-app&response_type=code&scope=openid&prompt=login"
                + "&redirect_uri=" + URLEncoder.encode(CALLBACK, StandardCharsets.UTF_8)
                + "&code_challenge_method=S256&code_challenge=" + challenge);
        Matcher action = Pattern.compile("action=\"([^\"]+)\"").matcher(page.body());
        assertThat(action.find()).isTrue();
        return browser.post(action.group(1).replace("&amp;", "&"), Map.of("username", username, "password", password));
    }

    /** {@code access_token}, {@code id_token} y {@code refresh_token} de una persona. */
    public JsonNode tokens(TestBrowser browser, String username) throws Exception {
        return tokens(browser, username, KeycloakTestConfig.PASSWORD);
    }

    public JsonNode tokens(TestBrowser browser, String username, String password) throws Exception {
        return exchange(browser, typePassword(browser, username, password));
    }

    /** Quien usa el código de su celular. */
    public JsonNode tokens(TestBrowser browser, String username, String password, String otp) throws Exception {
        HttpResponse<String> page = typePassword(browser, username, password);
        while (page.statusCode() == 302) {
            page = browser.get(page.headers().firstValue("location").orElseThrow());
        }
        Matcher action = Pattern.compile("<form[^>]*action=\"([^\"]+)\"").matcher(page.body());
        assertThat(action.find()).isTrue();
        return exchange(browser, browser.post(action.group(1).replace("&amp;", "&"), Map.of("otp", otp)));
    }

    private JsonNode exchange(TestBrowser browser, HttpResponse<String> loggedIn) throws Exception {
        assertThat(loggedIn.statusCode()).isEqualTo(302);
        String location = loggedIn.headers().firstValue("location").orElseThrow();
        assertThat(location).startsWith(CALLBACK);
        Matcher code = Pattern.compile("[?&]code=([^&]+)").matcher(location);
        assertThat(code.find()).isTrue();
        HttpResponse<String> response = browser.post(
                issuer + "/protocol/openid-connect/token",
                Map.of(
                        "grant_type",
                        "authorization_code",
                        "client_id",
                        "techstore-app",
                        "code",
                        code.group(1),
                        "redirect_uri",
                        CALLBACK,
                        "code_verifier",
                        VERIFIER));
        assertThat(response.statusCode()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body());
    }
}
