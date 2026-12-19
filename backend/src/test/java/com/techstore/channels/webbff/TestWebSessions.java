package com.techstore.channels.webbff;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;

/** Sesiones web ya abiertas, sin pasar por Keycloak. */
public final class TestWebSessions {

    private TestWebSessions() {}

    /** Abre una sesión que lleva {@code unused} sin uso y devuelve su cookie. */
    public static <S extends Session> String open(SessionRepository<S> repository, UUID sub, Duration unused) {
        S session = repository.createSession();
        session.setAttribute("sub", sub.toString());
        session.setAttribute("id_token", "token-de-" + sub);
        session.setLastAccessedTime(Instant.now().minus(unused));
        repository.save(session);
        return cookie(session.getId());
    }

    public static String cookie(String id) {
        return "SESSION=" + Base64.getEncoder().encodeToString(id.getBytes(StandardCharsets.UTF_8));
    }
}
