package com.techstore.channels.webbff;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.security.web.context.HttpRequestResponseHolder;
import org.springframework.security.web.context.SecurityContextRepository;

/**
 * Guarda en la sesión dos textos, no objetos de Spring: así una versión nueva del servidor lee las sesiones abiertas
 * (H1-E23, research R7).
 */
class WebSecurityContextRepository implements SecurityContextRepository {

    static final String SUB = "sub";
    static final String ID_TOKEN = "id_token";

    @Override
    @SuppressWarnings("deprecation") // La interfaz todavía obliga a implementarlo
    public SecurityContext loadContext(HttpRequestResponseHolder holder) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        String sub = sub(holder.getRequest());
        if (sub != null) {
            context.setAuthentication(new PreAuthenticatedAuthenticationToken(new WebPrincipal(sub), null, List.of()));
        }
        return context;
    }

    @Override
    public void saveContext(SecurityContext context, HttpServletRequest request, HttpServletResponse response) {
        Authentication login = context.getAuthentication();
        if (login != null && login.getPrincipal() instanceof OidcUser user) {
            HttpSession session = request.getSession();
            session.setAttribute(SUB, user.getSubject());
            session.setAttribute(ID_TOKEN, user.getIdToken().getTokenValue());
        }
    }

    @Override
    public boolean containsContext(HttpServletRequest request) {
        return sub(request) != null;
    }

    private static String sub(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session == null ? null : (String) session.getAttribute(SUB);
    }
}
