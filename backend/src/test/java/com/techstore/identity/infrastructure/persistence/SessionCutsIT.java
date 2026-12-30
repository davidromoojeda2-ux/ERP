package com.techstore.identity.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.application.port.out.UserPhoneStore;
import com.techstore.identity.domain.account.SessionCutoff;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Lo que cierra el Administrador o el sistema no conserva ninguna sesión ni permiso pendiente (specs/009, R20 y R22). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class SessionCutsIT {

    private static final UUID ANA = H1Data.id("014");
    private static final UUID ELENA = H1Data.id("010");
    private static final Instant NOW = Instant.now().truncatedTo(ChronoUnit.MILLIS);

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    UserLogins logins;

    @Autowired
    UserPhoneStore phones;

    @Autowired
    UserAccountStore accounts;

    @BeforeEach
    void load() {
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
    }

    @AfterEach
    void clear() {
        AccessData.clear(dataSource);
    }

    @Test
    void R20_everyCutByAnotherPersonForgetsTheKeptSessionAndThePermit() {
        assertForgotten(() -> logins.closeSessions(ANA, NOW));
        assertForgotten(() -> phones.clearPhoneAndCloseSessions(ANA, ELENA, NOW));
        assertForgotten(() -> accounts.deactivate(ANA, ELENA, NOW));
        assertForgotten(() -> accounts.reactivate(ANA, ELENA, NOW));
    }

    private void assertForgotten(Runnable cut) {
        db.sql("update identity.app_user set sessions_valid_from = now(), kept_session_id = 'ana-1' where id = ?")
                .param(ANA)
                .update();
        db.sql("insert into identity.phone_change values (?, 'ana-1', now(), now() + interval '10 minutes')")
                .param(ANA)
                .update();

        cut.run();

        assertThat(logins.findByKeycloakSub(H1Data.id("214")).orElseThrow().cutoff())
                .isEqualTo(SessionCutoff.at(NOW));
        assertThat(db.sql("select count(*) from identity.phone_change")
                        .query(Long.class)
                        .single())
                .isZero();
    }
}
