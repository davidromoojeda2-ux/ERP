package com.techstore.identity.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
import java.util.List;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Una base con CU-19 en uso pasa a tener paquetes sin que nadie pierda accesos (specs/008, data-model.md). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class PackageSchemaIT {

    private static final String CU19_VERSION = "202612161200";

    @Autowired
    JdbcClient db;

    @Autowired
    PostgreSQLContainer postgres;

    @Test
    void RFLIC01_E9_whatAlreadyExistsStaysInTheBasicPackageAndAvailable() {
        db.sql("drop database if exists desde_cu19").update();
        db.sql("create database desde_cu19").update();
        DataSource fromCu19 = new DriverManagerDataSource(
                postgres.getJdbcUrl().replace("/" + postgres.getDatabaseName(), "/desde_cu19"),
                postgres.getUsername(),
                postgres.getPassword());
        JdbcClient old = JdbcClient.create(fromCu19);
        flyway(fromCu19, CU19_VERSION).migrate();
        old.sql("""
                insert into identity.app_module (code, name, menu_order) values ('users', 'Usuarios', 140);
                insert into identity.permission (code, module_code, action, label, position, sensitive, administrator_only)
                values ('user:view', 'users', 'VIEW', 'Ver', 0, true, false);
                insert into identity.profile_permission (profile_id, permission_code)
                select id, 'user:view' from identity.profile where code = 'ADMIN'
                """).update();
        AccessData.load(fromCu19);
        List<String> before = access(old);

        flyway(fromCu19, "latest").migrate();

        assertThat(before).isNotEmpty();
        assertThat(access(old)).isEqualTo(before);
        assertThat(old.sql("select code || ' ' || package_code || ' ' || available from identity.app_module")
                        .query(String.class)
                        .list())
                .containsExactly("users BASIC true");

        // Volver a la versión anterior: guarda sus módulos sin conocer los paquetes
        old.sql("insert into identity.app_module (code, name, menu_order) values ('nuevo', 'Nuevo', 1)")
                .update();
        assertThat(old.sql("select available from identity.app_module where code = 'nuevo'")
                        .query(Boolean.class)
                        .single())
                .isFalse();
    }

    private static List<String> access(JdbcClient db) {
        return db.sql(
                        "select user_id || ' ' || branch_id || ' ' || permission_code from identity.v_user_access order by 1")
                .query(String.class)
                .list();
    }

    private static Flyway flyway(DataSource dataSource, String target) {
        return Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration")
                .defaultSchema("platform")
                .createSchemas(true)
                .target(target)
                // En aquella base no existían las vistas que hoy se repiten en cada despliegue (ADR-009)
                .repeatableSqlMigrationPrefix(target.equals("latest") ? "R" : "sin_repetibles")
                .load();
    }
}
