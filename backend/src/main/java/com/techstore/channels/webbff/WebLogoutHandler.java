package com.techstore.channels.webbff;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/**
 * {@code logoutWeb}: cierra la sesión web y devuelve la dirección que cierra la de Keycloak (H1-E13). Va después de la
 * autorización, que ya comprobó {@code session:close}.
 */
class WebLogoutHandler extends OncePerRequestFilter {

    static final RequestMatcher LOGOUT =
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/logout");

    private final WebProperties web;
    private final JsonMapper json;

    WebLogoutHandler(WebProperties web, JsonMapper json) {
        this.web = web;
        this.json = json;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !LOGOUT.matches(request);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        HttpSession session = request.getSession();
        String idToken = String.valueOf(session.getAttribute(WebSecurityContextRepository.ID_TOKEN));
        session.invalidate();
        // Con id_token_hint Keycloak cierra sin pedir confirmación (research R5)
        String url =
                web.endSession("/ingreso") + "&id_token_hint=" + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(response.getOutputStream(), Map.of("endSessionUrl", url));
    }
}
