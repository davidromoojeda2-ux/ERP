package com.techstore.identity.application;

import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.TestWebSessions;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;

/** Llamadas a la API del ERP con una sesión web ya abierta con código del celular, como la de Elena. */
public final class AdminWeb {

    private static final String CSRF = "csrf-us3";

    private final HttpProbe probe;
    private final SessionRepository<?> sessions;

    public AdminWeb(int port, SessionRepository<?> sessions) {
        this.probe = new HttpProbe(port);
        this.sessions = sessions;
    }

    /** Cookie de una sesión abierta con contraseña y código. */
    public String session(UUID keycloakSub) {
        return session(keycloakSub, Instant.now().minusSeconds(5));
    }

    /** @param loginAt a qué hora escribió su contraseña */
    public String session(UUID keycloakSub, Instant loginAt) {
        return open(sessions, keycloakSub, loginAt, null);
    }

    /** @param sid el de su sesión en Keycloak */
    public String session(UUID keycloakSub, Instant loginAt, String sid) {
        return open(sessions, keycloakSub, loginAt, sid);
    }

    public HttpResponse<String> get(String cookie, String path) throws Exception {
        return probe.get(path, "Cookie", cookie);
    }

    /** @param extraHeaders pares nombre, valor */
    public HttpResponse<String> send(String method, String cookie, String path, String json, String... extraHeaders)
            throws Exception {
        List<String> headers = new ArrayList<>(List.of(
                "Content-Type", "application/json", "Cookie", cookie + "; XSRF-TOKEN=" + CSRF, "X-XSRF-TOKEN", CSRF));
        headers.addAll(List.of(extraHeaders));
        return probe.send(method, path, json, headers.toArray(String[]::new));
    }

    @SuppressWarnings("unchecked")
    private static <S extends Session> String open(
            SessionRepository<S> repository, UUID sub, Instant loginAt, String sid) {
        S session = repository.createSession();
        session.setAttribute("sub", sub.toString());
        session.setAttribute("id_token", "token-de-" + sub);
        session.setAttribute("login_at", loginAt);
        session.setAttribute("strong", true);
        session.setAttribute("client", "Chrome en Windows");
        if (sid != null) {
            session.setAttribute("sid", sid);
        }
        repository.save(session);
        return TestWebSessions.cookie(session.getId());
    }
}
