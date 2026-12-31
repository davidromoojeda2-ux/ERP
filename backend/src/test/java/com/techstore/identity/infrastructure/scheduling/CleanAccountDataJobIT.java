package com.techstore.identity.infrastructure.scheduling;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.port.in.system.CleanAccountDataUseCase;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Borra lo vencido y nada más (T109, data-model.md, «Limpieza»). */
@SpringBootTest
@Import(ContainersTestConfig.class)
class CleanAccountDataJobIT {

    private static final List<UUID> PEOPLE = List.of(H1Data.id("010"), H1Data.id("011"));

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    CleanAccountDataUseCase cleanAccountData;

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
    void R19_aChangeIsForgottenOnlyWhenKeycloakAlsoForgotIt() {
        change("47 hours", true);
        change("49 hours", true);
        change("72 hours", false);

        new CleanAccountDataJob(cleanAccountData).run();

        assertThat(count("account_change where applied_at is not null"))
                .as("Keycloak recuerda 24 horas")
                .isEqualTo(1);
        assertThat(count("account_change where applied_at is null"))
                .as("lo que falta terminar nunca se borra")
                .isEqualTo(1);
    }

    @Test
    void R21_R22_permitsAndCodeChecksAreForgottenAfterADay() {
        String[] ages = {"23 hours", "25 hours"};
        for (int i = 0; i < ages.length; i++) {
            db.sql("""
                            insert into identity.phone_change (user_id, session_id, granted_at, expires_at)
                            values (:user, 'sid', now() - cast(:age as interval) - interval '10 minutes',
                                now() - cast(:age as interval))
                            """).param("user", PEOPLE.get(i)).param("age", ages[i]).update();
            db.sql("""
                            insert into identity.code_check (user_id, checks, window_started_at)
                            values (:user, 1, now() - cast(:age as interval))
                            """).param("user", PEOPLE.get(i)).param("age", ages[i]).update();
        }

        new CleanAccountDataJob(cleanAccountData).run();

        assertThat(peopleIn("phone_change")).containsExactly(PEOPLE.getFirst());
        assertThat(peopleIn("code_check")).containsExactly(PEOPLE.getFirst());
    }

    private void change(String age, boolean applied) {
        db.sql("""
                        insert into identity.account_change (event_id, user_id, kind, occurred_at, session_id, result,
                            credentials_to_remove, applied_at)
                        values (:event, :user, 'PHONE', now() - cast(:age as interval), 'sid', 'PHONE_CHANGED', '{}',
                            case when :applied then now() - cast(:age as interval) end)
                        """)
                .param("event", UUID.randomUUID())
                .param("user", PEOPLE.getFirst())
                .param("age", age)
                .param("applied", applied)
                .update();
    }

    private long count(String from) {
        return db.sql("select count(*) from identity." + from).query(Long.class).single();
    }

    private List<UUID> peopleIn(String table) {
        return db.sql("select user_id from identity." + table).query(UUID.class).list();
    }
}
