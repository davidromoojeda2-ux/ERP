package com.techstore.identity;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.application.CatalogData;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Armar lo que la persona puede hacer, que ocurre en cada solicitud, con 300 personas y 50 perfiles (RF-LIC-01 T026).
 * Pasar de 20 ms reabre la decisión de leerlo sin caché (specs/007, research R2).
 *
 * <p>Corre con las demás para enterarse a tiempo. Vale la mejor de tres tandas: una pausa del equipo que prueba no es
 * lentitud del programa.
 */
@Tag("perf")
@SpringBootTest
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class AccessPerformanceTest {

    private static final int PEOPLE = 300;
    private static final int PROFILES = 50;
    private static final int WARM_UP = 1_000;
    private static final int SAMPLES = 1_000;
    private static final int ROUNDS = 3;
    private static final Duration LIMIT = Duration.ofMillis(20);

    @Autowired
    CurrentAuthorization authorization;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @BeforeEach
    void load() {
        CatalogData.load(dataSource);
        fill();
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
        RequestContextHolder.resetRequestAttributes();
        CatalogData.clear(dataSource);
    }

    @Test
    void R2_buildingWhatAPersonCanDoTakesLessThan20Milliseconds() {
        List<UUID> people = db.sql("select keycloak_sub from identity.app_user order by username")
                .query(UUID.class)
                .list();
        assertThat(people).hasSize(PEOPLE);
        assertThat(db.sql("select count(*) from identity.profile")
                        .query(Integer.class)
                        .single())
                .isEqualTo(PROFILES);

        IntStream.range(0, WARM_UP).forEach(turn -> build(people.get(turn % PEOPLE)));
        Duration best = IntStream.range(0, ROUNDS)
                .mapToObj(round -> p95(people))
                .min(Comparator.naturalOrder())
                .orElseThrow();
        assertThat(best).isLessThan(LIMIT);
    }

    private Duration p95(List<UUID> people) {
        long[] nanos = IntStream.range(0, SAMPLES)
                .mapToLong(turn -> build(people.get(turn % PEOPLE)))
                .sorted()
                .toArray();

        Duration p95 = Duration.ofNanos(nanos[SAMPLES * 95 / 100 - 1]);
        System.out.printf(
                "Armar los permisos: p50 %.1f ms, p95 %.1f ms, máximo %.1f ms%n",
                nanos[SAMPLES / 2 - 1] / 1e6, p95.toNanos() / 1e6, nanos[SAMPLES - 1] / 1e6);
        return p95;
    }

    /** En una solicitud nueva: dentro de la misma, lo leído se reutiliza y la medida saldría en cero. */
    private long build(UUID person) {
        SecurityContextHolder.getContext()
                .setAuthentication(new TestingAuthenticationToken(person.toString(), null, "AUTH_STRONG"));
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(new MockHttpServletRequest()));
        long start = System.nanoTime();
        assertThat(authorization.get().branches()).isNotEmpty();
        return System.nanoTime() - start;
    }

    /** Completa hasta 50 perfiles con todas las acciones y 300 personas con tres perfiles en cada sucursal. */
    private void fill() {
        db.sql("""
                insert into identity.profile (id, name, name_key, status)
                select uuidv7(), 'Perfil ' || n, 'perfil ' || n, 'ACTIVO'
                from generate_series(1, ? - (select count(*) from identity.profile)) as n
                """).param(PROFILES).update();
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select profile.id, permission.code from identity.profile
                cross join identity.permission
                where profile.name_key like 'perfil %' and not permission.administrator_only
                """).update();
        db.sql("""
                insert into identity.profile_limit (profile_id, limit_type, value)
                select profile.id, limit_type, 10 from identity.profile
                cross join unnest(array['DISCOUNT_PCT', 'VOID_AMOUNT', 'RETURN_AMOUNT', 'PO_APPROVAL_AMOUNT']) as limit_type
                where profile.name_key like 'perfil %'
                """).update();
        db.sql("""
                insert into identity.app_user (id, keycloak_sub, username, display_name, search_key, status)
                select uuidv7(), gen_random_uuid(), 'persona' || n, 'Persona ' || n, 'persona ' || n, 'ACTIVO'
                from generate_series(1, ? - (select count(*) from identity.app_user)) as n
                """).param(PEOPLE).update();
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), person.id, granted.id, branch.id
                from (select id, row_number() over (order by username) as n from identity.app_user
                      where username like 'persona%') as person
                join (select id, row_number() over (order by name_key) as n, count(*) over () as total
                      from identity.profile where name_key like 'perfil %') as granted
                    on (granted.n - person.n % granted.total + granted.total) % granted.total < 3
                cross join identity.branch
                """).update();
        // Rocío entra sin perfil en los datos de ejemplo: aquí todas las personas tienen alguno
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), person.id, profile.id, branch.id from identity.app_user as person
                cross join identity.branch
                join identity.profile on profile.code = 'VENDEDOR'
                where not exists (select 1 from identity.user_profile where user_id = person.id)
                """).update();
        db.sql("analyze").update();
    }
}
