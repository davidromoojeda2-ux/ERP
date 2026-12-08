package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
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
    void mongoDeletesExpiredSessionsByItself() {
        assertThat(mongo.indexOps("web_session").getIndexInfo())
                .anyMatch(index -> index.getExpireAfter().isPresent());
    }
}
