package com.techstore.channels.webbff;

import com.techstore.channels.security.ClientName;
import com.techstore.identity.api.LoginDetails;
import com.techstore.identity.api.LoginFacts;
import com.techstore.identity.api.RegisterLogin;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.security.web.context.HttpRequestResponseHolder;
import org.springframework.security.web.context.SecurityContextRepository;

/**
 * Guarda en la sesión solo valores simples de Java, no objetos de Spring: así una versión nueva del servidor lee las
 * sesiones abiertas (H1-E23, research R7, R10 y R14).
 */
class WebSecurityContextRepository implements SecurityContextRepository {

    static final String SUB = "sub";
    static final String ID_TOKEN = "id_token";
    static final String LOGIN_AT = "login_at";
    static final String STRONG = "strong";
    static final String CLIENT = "client";
    static final String SID = "sid";
    private static final String STRONG_AUTHORITY = "AUTH_STRONG";

    private final RegisterLogin registerLogin;

    WebSecurityContextRepository(RegisterLogin registerLogin) {
        this.registerLogin = registerLogin;
    }

    @Override
    @SuppressWarnings("deprecation") // La interfaz todavía obliga a implementarlo
    public SecurityContext loadContext(HttpRequestResponseHolder holder) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        HttpSession session = holder.getRequest().getSession(false);
        String sub = session == null ? null : (String) session.getAttribute(SUB);
        if (sub != null) {
            boolean strong = Boolean.TRUE.equals(session.getAttribute(STRONG));
            List<GrantedAuthority> authorities =
                    strong ? List.of(new SimpleGrantedAuthority(STRONG_AUTHORITY)) : List.of();
            PreAuthenticatedAuthenticationToken login =
                    new PreAuthenticatedAuthenticationToken(new WebPrincipal(sub), null, authorities);
            login.setDetails(new LoginDetails(
                    (String) session.getAttribute(CLIENT), (String) session.getAttribute(SID), (Instant)
                            session.getAttribute(LOGIN_AT)));
            context.setAuthentication(login);
        }
        return context;
    }

    @Override
    public void saveContext(SecurityContext context, HttpServletRequest request, HttpServletResponse response) {
        Authentication login = context.getAuthentication();
        if (login != null && login.getPrincipal() instanceof OidcUser user) {
            UUID sub = UUID.fromString(Objects.requireNonNull(user.getSubject()));
            // RecentLoginValidator ya rechazó un ingreso sin auth_time
            Instant authTime = user.getIdToken().getClaimAsInstant("auth_time");
            List<String> amr = user.getIdToken().getClaimAsStringList("amr");
            boolean otpInToken = amr != null && amr.contains("otp");
            String sid = user.getIdToken().getClaimAsString(SID);
            boolean strong = registerLogin.register(new LoginFacts(sub, authTime, otpInToken, true, sid));

            HttpSession session = request.getSession();
            session.setAttribute(SUB, user.getSubject());
            session.setAttribute(ID_TOKEN, user.getIdToken().getTokenValue());
            session.setAttribute(LOGIN_AT, authTime);
            session.setAttribute(STRONG, strong);
            if (sid != null) {
                session.setAttribute(SID, sid);
            }
            String client = ClientName.of(request.getHeader("User-Agent"));
            if (client != null) {
                session.setAttribute(CLIENT, client);
            }
        }
    }

    @Override
    public boolean containsContext(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute(SUB) != null;
    }
}
