package com.techstore.identity;

import java.util.UUID;
import javax.sql.DataSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

/** Datos de ejemplo de H1 (specs/005, data-model.md). */
public final class H1Data {

    public static final UUID ANA = id("201");
    public static final UUID LUIS = id("202");
    public static final UUID ROCIO = id("203");
    public static final UUID PEDRO = id("204");
    public static final UUID ONLY_IN_KEYCLOAK = id("205");

    private H1Data() {}

    public static UUID id(String end) {
        return UUID.fromString("01940000-0000-7000-8000-000000000" + end);
    }

    public static void clear(DataSource dataSource) {
        JdbcClient.create(dataSource)
                .sql("truncate identity.user_branch, identity.app_user, identity.branch")
                .update();
    }

    public static void load(DataSource dataSource) {
        ResourceDatabasePopulator script =
                new ResourceDatabasePopulator(new ClassPathResource("db/seed/h1/R__h1_datos_ejemplo.sql"));
        script.setSqlScriptEncoding("UTF-8");
        script.execute(dataSource);
    }
}
