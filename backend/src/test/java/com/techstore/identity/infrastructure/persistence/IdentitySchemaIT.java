package com.techstore.identity.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.H1Data;
import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Restricciones y datos de ejemplo de specs/005, data-model.md. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class IdentitySchemaIT {

    @Autowired
    DataSource dataSource;

    private JdbcClient db;

    @BeforeEach
    void load() {
        db = JdbcClient.create(dataSource);
        H1Data.clear(dataSource);
        H1Data.load(dataSource);
    }

    @AfterEach
    void clear() {
        H1Data.clear(dataSource);
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "update identity.app_user set keycloak_sub = null",
                "update identity.app_user set keycloak_sub = gen_random_uuid(), display_name = ' '",
                "update identity.app_user set display_name = null",
                "update identity.app_user set display_name = repeat('a', 121)",
                "update identity.app_user set status = 'OTRO'",
                "update identity.app_user set status = null",
                "update identity.app_user set created_at = null",
                "update identity.app_user set updated_at = null",
                "update identity.app_user set version = null",
                "insert into identity.app_user (id, keycloak_sub, username, display_name, search_key, status)"
                        + " select gen_random_uuid(), keycloak_sub, 'otra', 'Otra', 'otra', 'ACTIVO' from identity.app_user"
                        + " where username = 'ana'",
                "update identity.branch set name = ' ' where name = 'Surco'",
                "update identity.branch set name = null",
                "update identity.branch set name = repeat('a', 81) where name = 'Surco'",
                "update identity.branch set name = 'MIRAFLORES' where name = 'Surco'",
                "update identity.branch set status = 'OTRO'",
                "update identity.branch set status = null",
                "update identity.branch set created_at = null",
                "update identity.branch set updated_at = null",
                "update identity.branch set version = null",
            })
    void rejectsInvalidData(String sql) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> db.sql(sql).update());
    }

    @Test
    void H1_E5_loadingTheSampleDataAgainKeepsManualChanges() {
        db.sql("update identity.branch set name = 'Larcomar' where name = 'Miraflores'")
                .update();
        db.sql("update identity.app_user set status = 'INACTIVO' where display_name = 'Luis Rojas'")
                .update();
        db.sql("delete from identity.user_profile where user_id = ? and branch_id = ?")
                .params(H1Data.id("001"), H1Data.id("102"))
                .update();
        List<String> changed = snapshot();

        H1Data.load(dataSource);

        assertThat(snapshot())
                .isEqualTo(changed)
                .containsExactly(
                        "Ana Torres ACTIVO Larcomar",
                        "Luis Rojas INACTIVO Larcomar",
                        "Pedro Díaz INACTIVO Larcomar",
                        "Rocío Salinas ACTIVO -");
        assertThat(db.sql("select count(*) from identity.branch")
                        .query(Integer.class)
                        .single())
                .isEqualTo(3);
    }

    private List<String> snapshot() {
        return db.sql("""
                        select concat_ws(' ', u.display_name, u.status, coalesce(b.name, '-'))
                        from identity.app_user u
                        left join identity.user_profile ub on ub.user_id = u.id
                        left join identity.branch b on b.id = ub.branch_id
                        order by u.display_name, b.name
                        """).query(String.class).list();
    }
}
