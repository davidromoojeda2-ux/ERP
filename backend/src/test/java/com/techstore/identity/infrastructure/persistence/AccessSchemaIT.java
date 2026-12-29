package com.techstore.identity.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import java.util.List;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Tablas de specs/007, data-model.md: migración desde H1, datos iniciales y restricciones. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class AccessSchemaIT {

    private static final String H1_VERSION = "202612081800";

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    PostgreSQLContainer postgres;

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
    void FR_005_peopleFromH1KeepTheirBranchesThroughAProfile() {
        db.sql("drop database if exists desde_h1").update();
        db.sql("create database desde_h1").update();
        DataSource fromH1 = new DriverManagerDataSource(
                postgres.getJdbcUrl().replace("/" + postgres.getDatabaseName(), "/desde_h1"),
                postgres.getUsername(),
                postgres.getPassword());
        JdbcClient h1 = JdbcClient.create(fromH1);
        flyway(fromH1, H1_VERSION).migrate();
        h1.sql("""
                insert into identity.branch (id, name, status)
                values ('01940000-0000-7000-8000-000000000101', 'Miraflores', 'ACTIVO'),
                       ('01940000-0000-7000-8000-000000000102', 'San Isidro', 'INACTIVO');
                insert into identity.app_user (id, keycloak_sub, display_name, status)
                values ('01940000-0000-7000-8000-000000000001', gen_random_uuid(), 'Ana Torres', 'ACTIVO'),
                       ('01940000-0000-7000-8000-000000000003', gen_random_uuid(), 'Rocío Ñahui', 'ACTIVO'),
                       ('01940000-0000-7000-8000-000000000099', gen_random_uuid(), 'Otra Persona', 'INACTIVO');
                insert into identity.user_branch (user_id, branch_id)
                values ('01940000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000101'),
                       ('01940000-0000-7000-8000-000000000001', '01940000-0000-7000-8000-000000000102'),
                       ('01940000-0000-7000-8000-000000000099', '01940000-0000-7000-8000-000000000101')
                """).update();

        flyway(fromH1, "latest").migrate();

        assertThat(h1.sql("select to_regclass('identity.user_branch') is null")
                        .query(Boolean.class)
                        .single())
                .isTrue();
        assertThat(people(h1))
                .containsExactly(
                        "Ana Torres: Vendedor en Miraflores",
                        "Ana Torres: Vendedor en San Isidro",
                        "Otra Persona: Vendedor en Miraflores",
                        "Rocío Ñahui: -");
        assertThat(h1.sql("select search_key from identity.app_user where display_name = 'Rocío Ñahui'")
                        .query(String.class)
                        .single())
                .startsWith("rocio nahui p-");

        H1Data.load(fromH1);

        assertThat(h1.sql("select username from identity.app_user order by username")
                        .query(String.class)
                        .list())
                .contains("ana", "rocio", "luis", "pedro")
                .filteredOn(username -> username.startsWith("p-"))
                .hasSize(1);
        List<String> expected = List.of(
                "Ana Torres: Supervisor en Miraflores",
                "Ana Torres: Supervisor en San Isidro",
                "Luis Rojas: Cajero en Miraflores",
                "Otra Persona: Vendedor en Miraflores",
                "Pedro Díaz: Almacenero en Miraflores",
                "Rocío Ñahui: -");
        assertThat(people(h1)).as("los mismos perfiles que en una base nueva").isEqualTo(expected);

        h1.sql("delete from identity.user_profile where branch_id = '01940000-0000-7000-8000-000000000102'")
                .update();
        H1Data.load(fromH1);
        assertThat(people(h1)).as("no devuelve lo quitado a mano").hasSize(expected.size() - 1);
    }

    private static Flyway flyway(DataSource target, String version) {
        return Flyway.configure()
                .dataSource(target)
                .locations("classpath:db/migration")
                .defaultSchema("platform")
                .createSchemas(true)
                .target(version)
                // En aquella base no existían las vistas que hoy se repiten en cada despliegue (ADR-009)
                .repeatableSqlMigrationPrefix(version.equals("latest") ? "R" : "sin_repetibles")
                .load();
    }

    private static List<String> people(JdbcClient from) {
        return from.sql("""
                        select u.display_name || ': ' || coalesce(p.name || ' en ' || coalesce(b.name, 'todas'), '-')
                        from identity.app_user u
                        left join identity.user_profile up on up.user_id = u.id
                        left join identity.profile p on p.id = up.profile_id
                        left join identity.branch b on b.id = up.branch_id
                        order by u.display_name, b.name
                        """).query(String.class).list();
    }

    @Test
    void FR_006_thereAreTwelveInitialProfilesWithTheirLimits() {
        assertThat(db.sql("select code from identity.profile where code is not null")
                        .query(String.class)
                        .list())
                .containsExactlyInAnyOrder(
                        "ADMIN",
                        "GERENTE",
                        "SUPERVISOR",
                        "CAJERO",
                        "VENDEDOR",
                        "ALMACENERO",
                        "TECNICO",
                        "COMPRADOR",
                        "CONTADOR",
                        "RRHH",
                        "AUDITOR",
                        "MARKETING");
        assertThat(db.sql("""
                        select p.name || ' ' || string_agg(l.limit_type || '=' || l.value, ' ' order by l.limit_type)
                        from identity.profile p join identity.profile_limit l on l.profile_id = p.id
                        where p.code is not null group by p.name order by p.name
                        """).query(String.class).list())
                .containsExactly(
                        "Cajero DISCOUNT_PCT=5",
                        "Comprador PO_APPROVAL_AMOUNT=5000",
                        "Gerente DISCOUNT_PCT=30 PO_APPROVAL_AMOUNT=50000 RETURN_AMOUNT=20000 VOID_AMOUNT=20000",
                        "Supervisor DISCOUNT_PCT=15 RETURN_AMOUNT=3000 VOID_AMOUNT=3000");
    }

    @Test
    void thePeopleOfTheSpecificationAreLoaded() {
        assertThat(people(db))
                .contains(
                        "Elena Paredes: Administrador en todas",
                        "Hugo Salas: Jefe de tienda en San Isidro",
                        "Jorge Ramos: Comprador en Miraflores",
                        "Jorge Ramos: Comprador en San Isidro",
                        "Rocío Salinas: -")
                .hasSize(15);
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "update identity.app_user set username = null where username = 'jramos'",
                "update identity.app_user set username = 'jr' where username = 'jramos'",
                "update identity.app_user set username = 'JRamos' where username = 'jramos'",
                "update identity.app_user set username = 'j ramos' where username = 'jramos'",
                "update identity.app_user set username = repeat('a', 31) where username = 'jramos'",
                "update identity.app_user set username = 'bluna' where username = 'jramos'",
                "update identity.app_user set search_key = null",
                "update identity.app_user set email = repeat('a', 255)",
                "update identity.app_user set creation_key = gen_random_uuid() where username = 'jramos'",
                "update identity.app_user set creation_key = '01940000-0000-7000-8000-000000000001', creation_hash = repeat('a', 64)",
                "insert into identity.app_module (code, name, menu_order) values ('Ventas', 'Ventas', 1)",
                "update identity.app_module set package_code = 'basico'",
                "insert into identity.permission values ('sin_accion', 'users', 'VIEW', 'Ver', 0, true, false)",
                "insert into identity.permission values ('a:b', 'no_existe', 'VIEW', 'Ver', 0, true, false)",
                "insert into identity.permission values ('a:b', 'users', 'OTRA', 'Ver', 0, true, false)",
                "update identity.profile set status = 'INACTIVO' where code = 'ADMIN'",
                "update identity.profile set status = 'OTRO' where code = 'CAJERO'",
                "update identity.profile set name_key = 'gerente' where code = 'CAJERO'",
                "update identity.profile set code = 'GERENTE' where code = 'CAJERO'",
                "update identity.profile set name = ' ' where code = 'CAJERO'",
                "update identity.profile set name = repeat('a', 61) where code = 'CAJERO'",
                "update identity.profile_limit set value = 101 where limit_type = 'DISCOUNT_PCT'",
                "update identity.profile_limit set value = -1",
                "update identity.profile_limit set value = 1000000 where limit_type = 'VOID_AMOUNT'",
                "update identity.profile_limit set limit_type = 'OTRO' where limit_type = 'PO_APPROVAL_AMOUNT'",
                "update identity.user_profile set user_id = gen_random_uuid()",
                "update identity.user_profile set profile_id = gen_random_uuid()",
                "update identity.user_profile set branch_id = gen_random_uuid()",
                "update identity.user_profile set branch_id = null where branch_id is not null",
                "insert into identity.user_profile (id, user_id, profile_id, branch_id)"
                        + " select gen_random_uuid(), user_id, profile_id, branch_id from identity.user_profile where branch_id is null",
                "insert into identity.profile_delegation select user_id, '01940000-0000-7000-8000-000000000101',"
                        + " 'profile:delegate', user_id, now() from identity.user_profile limit 1",
                "insert into identity.temporary_password select id, now(), now() from identity.app_user limit 1",
            })
    void rejectsInvalidData(String sql) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> db.sql(sql).update());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            permission         | (module_code, "position")
            profile_permission | (permission_code)
            user_profile       | (profile_id)
            user_profile       | (branch_id, user_id)
            """)
    void queriesHaveTheirIndex(String table, String columns) {
        assertThat(db.sql("select indexdef from pg_indexes where schemaname = 'identity' and tablename = ?")
                        .param(table)
                        .query(String.class)
                        .list())
                .anyMatch(index -> index.endsWith(columns));
    }

    @Test
    void FR_001_FR_018_accessComesFromActiveProfilesInTheirBranch() {
        db.sql(
                        "insert into identity.profile_permission select id, 'user:view' from identity.profile where code = 'SUPERVISOR'")
                .update();

        assertThat(access("atorres")).containsExactly("Miraflores user:view true");
        assertThat(access("jramos")).isEmpty();
        assertThat(access("eparedes")).contains("Centro user:view true", "San Isidro profile:delegate true");

        db.sql("insert into identity.branch (id, name, status) values (gen_random_uuid(), 'Surco', 'ACTIVO')")
                .update();
        assertThat(access("eparedes")).as("sucursal nueva").contains("Surco user:view true");

        db.sql("update identity.profile set status = 'INACTIVO' where code = 'SUPERVISOR'")
                .update();
        assertThat(access("atorres")).as("perfil inactivo").isEmpty();

        db.sql("""
                insert into identity.profile_delegation
                select a.id, b.id, 'profile:view', a.id, now()
                from identity.app_user a, identity.branch b where a.username = 'atorres' and b.name = 'Centro'
                """).update();
        assertThat(access("atorres")).as("designación").containsExactly("Centro profile:view true");

        db.sql("update identity.branch set status = 'INACTIVO' where name = 'Centro'")
                .update();
        assertThat(access("atorres")).as("sucursal inactiva").isEmpty();
    }

    private List<String> access(String username) {
        return db.sql("""
                        select b.name || ' ' || a.permission_code || ' ' || a.sensitive
                        from identity.v_user_access a
                        join identity.app_user u on u.id = a.user_id
                        join identity.branch b on b.id = a.branch_id
                        where u.username = ? order by 1
                        """).param(username).query(String.class).list();
    }
}
