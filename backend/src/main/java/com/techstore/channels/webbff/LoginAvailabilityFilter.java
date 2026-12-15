package com.techstore.channels.webbff;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Inicio del ingreso. Si Keycloak no responde, vuelve a la web con el motivo (research R16). {@code /oauth2/start}
 * cierra primero la sesión anterior, la web y la de Keycloak, para que la página no proponga a otra persona (research R5, plan B).
 */
class LoginAvailabilityFilter extends OncePerRequestFilter {

    static final String START_PATH = "/oauth2/start";

    private static final Duration REMEMBER = Duration.ofSeconds(5);

    private final WebProperties web;
    private final RestClient keycloak;
    private boolean responds;
    private long checkedAt = System.nanoTime() - REMEMBER.toNanos();

    LoginAvailabilityFilter(WebProperties web) {
        this.web = web;
        keycloak = RestClient.builder()
                .requestFactory(KeycloakHttp.withReadTimeout(Duration.ofSeconds(2)))
                .build();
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
            HttpSession previous = request.getSession(false);
            if (previous != null) {
                previous.invalidate();
            }
            response.sendRedirect(web.endSession(WebProperties.LOGIN_PATH));
        } else {
            chain.doFilter(request, response);
        }
    }

    /** Recuerda la respuesta unos segundos y pregunta una sola vez: muchas visitas no se vuelven muchas llamadas. */
    private synchronized boolean keycloakResponds() {
        if (System.nanoTime() - checkedAt >= REMEMBER.toNanos()) {
            responds = askKeycloak();
            checkedAt = System.nanoTime();
        }
        return responds;
    }

    private boolean askKeycloak() {
        try {
            keycloak.get().uri(URI.create(web.issuer())).retrieve().toBodilessEntity();
            return true;
        } catch (RestClientException unavailable) {
            logger.warn("Keycloak no responde: " + unavailable.getClass().getSimpleName());
            return false;
        }
    }
}
