package com.techstore.channels.webbff;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Inicio del ingreso. Si Keycloak no responde, vuelve a la web con el motivo (research R16). {@code /oauth2/start}
 * cierra primero la sesión anterior de Keycloak, para que la página no proponga a otra persona (research R5, plan B).
 */
class LoginAvailabilityFilter extends OncePerRequestFilter {

    static final String START_PATH = "/oauth2/start";

    private static final Duration TIMEOUT = Duration.ofSeconds(2);

    private final WebProperties web;
    private final RestClient keycloak;

    LoginAvailabilityFilter(WebProperties web) {
        this.web = web;
        SimpleClientHttpRequestFactory http = new SimpleClientHttpRequestFactory();
        http.setConnectTimeout(TIMEOUT);
        http.setReadTimeout(TIMEOUT);
        keycloak = RestClient.builder().requestFactory(http).build();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !START_PATH.equals(path) && !WebProperties.LOGIN_PATH.equals(path);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!keycloakResponds()) {
            response.sendRedirect(web.loginError("LOGIN_UNAVAILABLE"));
        } else if (START_PATH.equals(request.getServletPath())) {
            response.sendRedirect(web.endSession(WebProperties.LOGIN_PATH));
        } else {
            chain.doFilter(request, response);
        }
    }

    private boolean keycloakResponds() {
        try {
            keycloak.get().uri(URI.create(web.issuer())).retrieve().toBodilessEntity();
            return true;
        } catch (RestClientException unavailable) {
            logger.warn("Keycloak no responde: " + unavailable.getClass().getSimpleName());
            return false;
        }
    }
}
