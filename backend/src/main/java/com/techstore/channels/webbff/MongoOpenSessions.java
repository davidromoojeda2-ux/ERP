package com.techstore.channels.webbff;

import com.techstore.identity.api.OpenSessions;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.mongodb.spring.session.MongoSession;
import org.springframework.stereotype.Component;

/** Las sesiones web abiertas, para la ficha de la persona (T075, research R14). */
@Component
class MongoOpenSessions implements OpenSessions {

    private final WebSessions sessions;

    MongoOpenSessions(WebSessions sessions) {
        this.sessions = sessions;
    }

    @Override
    public List<OpenSession> of(UUID keycloakSub) {
        return sessions.openOf(keycloakSub).stream()
                .map(MongoOpenSessions::describe)
                .toList();
    }

    private static OpenSession describe(MongoSession session) {
        Instant loginAt = session.getAttribute(WebSecurityContextRepository.LOGIN_AT);
        return new OpenSession(
                session.getAttribute(WebSecurityContextRepository.SID),
                session.getAttribute(WebSecurityContextRepository.CLIENT),
                Objects.requireNonNullElse(loginAt, session.getCreationTime()));
    }
}
