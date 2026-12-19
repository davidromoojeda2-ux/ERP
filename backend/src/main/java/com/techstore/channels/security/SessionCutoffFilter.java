package com.techstore.channels.security;

import com.techstore.identity.api.SessionValidity;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationTrustResolver;
import org.springframework.security.authentication.AuthenticationTrustResolverImpl;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Rechaza con 401 {@code SESSION_EXPIRED} cualquier sesión web o token de la app emitido antes de
 * {@code sessions_valid_from} (T034, research R14).
 */
public class SessionCutoffFilter extends OncePerRequestFilter {

    private static final String LOGIN_AT = "login_at";

    private final AuthenticationTrustResolver trust = new AuthenticationTrustResolverImpl();
    private final SessionValidity sessionValidity;

    public SessionCutoffFilter(SessionValidity sessionValidity) {
        this.sessionValidity = sessionValidity;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (trust.isAuthenticated(auth)) {
            UUID sub = parseUuid(auth.getName());
            if (sub != null && !sessionValidity.isValid(sub, loginAt(request, auth))) {
                HttpSession session = request.getSession(false);
                if (session != null) {
                    session.invalidate();
                }
                SecurityContextHolder.clearContext();
                ErrorCodes.send(request, response, HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED");
                return;
            }
        }
        chain.doFilter(request, response);
    }

    private static Instant loginAt(HttpServletRequest request, Authentication auth) {
        if (auth instanceof JwtAuthenticationToken jwt) {
            Instant authTime = jwt.getToken().getClaimAsInstant("auth_time");
            return authTime != null ? authTime : jwt.getToken().getIssuedAt();
        }
        HttpSession session = request.getSession(false);
        return session == null ? null : (Instant) session.getAttribute(LOGIN_AT);
    }

    private static UUID parseUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException invalid) {
            return null;
        }
    }
}
