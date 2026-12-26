package com.techstore.identity.infrastructure.startup;

import static com.techstore.identity.KeycloakLogin.UPDATE_FORM;
import static com.techstore.identity.KeycloakLogin.WRONG_PASSWORD;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.AccessData;
import com.techstore.identity.KeycloakLogin;
import java.time.Duration;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * La primera Administradora y su recuperación desde la consola del servidor, sin web (T049, research R18): pasan por las
 * mismas reglas, dejan registro con «Equipo técnico» y muestran la contraseña una sola vez. Arranca sin puerto, como el jar.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT, properties = "server.port=-1")
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
@ExtendWith(OutputCaptureExtension.class)
class AdminAccountCommandIT {

    private static final Pattern PASSWORD = Pattern.compile("Contraseña temporal: (\\S+)");

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    AdminAccountCommand command;

    @BeforeEach
    void empty() {
        // Recién instalado: sin cuentas
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void R18_createsTheFirstAdministratorOnceWithAllBranches(CapturedOutput output) throws Exception {
        String username = unique("emendoza");

        int code = run(
                "--techstore.admin=crear",
                "--techstore.admin.usuario=" + username,
                "--techstore.admin.nombre=Elena Mendoza",
                "--techstore.admin.correo=elena@example.com");

        assertThat(code).isZero();
        String password = password(output.getOut());
        assertThat(output.getAll().split(Pattern.quote(password), -1)).hasSize(2);
        assertThat(db.sql("""
                        select count(*) from identity.app_user u
                        join identity.user_profile up on up.user_id = u.id and up.branch_id is null
                        join identity.profile p on p.id = up.profile_id and p.code = 'ADMIN'
                        where u.username = ? and u.updated_by is null
                        """).param(username).query(Integer.class).single()).isOne();
        assertThat(audit("user.created")).contains("Equipo técnico|SYSTEM").doesNotContain(password);
        assertThat(new KeycloakLogin(new TestBrowser(0), issuer)
                        .login(username, password)
                        .body())
                .contains(UPDATE_FORM);

        int again = run(
                "--techstore.admin=crear",
                "--techstore.admin.usuario=" + unique("otra"),
                "--techstore.admin.nombre=Otra Persona");

        assertThat(again).isEqualTo(1);
        assertThat(output.getOut()).contains("Ya hay un Administrador activo.");
        assertThat(db.sql("select count(*) from identity.app_user")
                        .query(Integer.class)
                        .single())
                .isOne();
    }

    @Test
    void R18_recoveryGivesANewTemporaryPasswordAndRemovesThePhone(CapturedOutput output) throws Exception {
        String username = unique("emendoza");
        run(
                "--techstore.admin=crear",
                "--techstore.admin.usuario=" + username,
                "--techstore.admin.nombre=Elena Mendoza");
        String first = password(output.getOut());
        db.sql("update identity.app_user set phone_connected_at = now() where username = ?")
                .param(username)
                .update();

        int code = run("--techstore.admin=recuperar", "--techstore.admin.usuario=" + username.toUpperCase());

        assertThat(code).isZero();
        Matcher all = PASSWORD.matcher(output.getOut());
        all.find();
        assertThat(all.find()).isTrue();
        String recovered = all.group(1);
        assertThat(recovered).isNotEqualTo(first);
        assertThat(db.sql("select phone_connected_at is null from identity.app_user where username = ?")
                        .param(username)
                        .query(Boolean.class)
                        .single())
                .isTrue();
        assertThat(audit("user.recovered")).contains("Equipo técnico|SYSTEM").doesNotContain(recovered);
        KeycloakLogin keycloak = new KeycloakLogin(new TestBrowser(0), issuer);
        assertThat(keycloak.login(username, first).body()).contains(WRONG_PASSWORD);
        assertThat(keycloak.login(username, recovered).body()).contains(UPDATE_FORM);
    }

    @Test
    void R18_rejectsWhatTheScreenWouldReject(CapturedOutput output) {
        assertThat(run("--techstore.admin=recuperar", "--techstore.admin.usuario=nadie"))
                .isEqualTo(1);
        assertThat(output.getOut()).contains("No hay un Administrador activo con ese usuario.");

        assertThat(run("--techstore.admin=crear", "--techstore.admin.usuario=E", "--techstore.admin.nombre="))
                .isEqualTo(1);
        assertThat(output.getOut()).contains("--techstore.admin.usuario:", "--techstore.admin.nombre:");

        assertThat(run("--techstore.admin=borrar")).isEqualTo(2);
        assertThat(db.sql("select count(*) from identity.app_user")
                        .query(Integer.class)
                        .single())
                .isZero();
    }

    private int run(String... args) {
        return command.execute(new DefaultApplicationArguments(args));
    }

    /** El registro de esa acción, que escribe audit al recibir el evento; tampoco lleva la contraseña. */
    private String audit(String action) {
        await().atMost(Duration.ofSeconds(10))
                .until(() -> db.sql("select count(*) from audit.audit_entry where action = ?")
                                .param(action)
                                .query(Integer.class)
                                .single()
                        > 0);
        return db.sql("""
                        select string_agg(actor_name || '|' || channel || '|' || action || '|' || detail, ' ')
                        from audit.audit_entry
                        """).query(String.class).single();
    }

    private static String password(String out) {
        Matcher matcher = PASSWORD.matcher(out);
        assertThat(matcher.find()).as(out).isTrue();
        return matcher.group(1);
    }

    private static String unique(String base) {
        return base + Long.toString(UUID.randomUUID().getMostSignificantBits() & 0xFFFFFF, 36);
    }
}
