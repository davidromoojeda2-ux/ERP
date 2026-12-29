package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.internal.MongoClientImpl;
import com.techstore.ContainersTestConfig;
import com.techstore.identity.api.OpenSessions;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;

/** mongodb-spring-session con Spring Boot 4.2 (research R7). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class WebSessionStoreIT {

    @Autowired
    SessionRepository<?> sessions;

    @Autowired
    WebSessions webSessions;

    @Autowired
    OpenSessions openSessions;

    @Autowired
    MongoTemplate mongo;

    @Test
    void savesReadsAndExpiresASession() {
        check(sessions);
    }

    private <S extends Session> void check(SessionRepository<S> repository) {
        S session = repository.createSession();
        session.setAttribute("dato", "valor");
        repository.save(session);

        S saved = repository.findById(session.getId());
        assertThat(saved.<String>getAttribute("dato")).isEqualTo("valor");
        assertThat(saved.getMaxInactiveInterval()).isEqualTo(Duration.ofMinutes(30));

        saved.setLastAccessedTime(Instant.now().minus(Duration.ofMinutes(31)));
        repository.save(saved);
        assertThat(repository.findById(session.getId())).isNull();
    }

    @Test
    void R14_findsOnlyTheOpenSessionsOfThatPerson() {
        UUID jorge = UUID.randomUUID();
        String open = TestWebSessions.open(sessions, jorge, Duration.ZERO);
        String closed = TestWebSessions.open(sessions, jorge, Duration.ZERO);
        TestWebSessions.open(sessions, jorge, Duration.ofMinutes(31));
        TestWebSessions.open(sessions, UUID.randomUUID(), Duration.ZERO);
        sessions.deleteById(id(closed));

        assertThat(webSessions.openOf(jorge))
                .singleElement()
                .satisfies(session -> assertThat(session.getId()).isEqualTo(id(open)));
        assertThat(openSessions.of(jorge))
                .singleElement()
                .satisfies(session -> assertThat(session.client()).isNull());
        assertThat(openSessions.of(UUID.randomUUID())).isEmpty();
    }

    private static String id(String cookie) {
        return new String(Base64.getDecoder().decode(cookie.substring("SESSION=".length())), StandardCharsets.UTF_8);
    }

    /** Quien escriba en MongoDB no puede hacer que el servidor cree objetos de cualquier clase. */
    @Test
    void unexpectedObjectsAreRejected() {
        rejectsUnexpected(sessions);
    }

    private <S extends Session> void rejectsUnexpected(SessionRepository<S> repository) {
        S session = repository.createSession();
        session.setAttribute("dato", new org.springframework.util.LinkedMultiValueMap<>());
        repository.save(session);

        assertThat(repository.findById(session.getId())).isNull();
    }

    /** Si MongoDB cae, la app sigue trabajando (ADR-015): el servidor no debe darse por caído. */
    @Test
    void healthDoesNotDependOnMongo(@Autowired ApplicationContext context) {
        assertThat(context.getBeanDefinitionNames()).noneMatch(name -> name.startsWith("mongoHealth"));
    }

    @Test
    void mongoFailsFast(@Autowired MongoClient client) {
        MongoClientSettings settings = ((MongoClientImpl) client).getSettings();
        assertThat(settings.getClusterSettings().getServerSelectionTimeout(TimeUnit.SECONDS))
                .isEqualTo(2);
        assertThat(settings.getSocketSettings().getConnectTimeout(TimeUnit.SECONDS))
                .isEqualTo(2);
        assertThat(settings.getSocketSettings().getReadTimeout(TimeUnit.SECONDS))
                .isEqualTo(5);
    }

    @Test
    void mongoDeletesExpiredSessionsByItself() {
        assertThat(mongo.indexOps("web_session").getIndexInfo())
                .anyMatch(index -> index.getExpireAfter().isPresent());
    }
}
