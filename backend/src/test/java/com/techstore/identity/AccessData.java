package com.techstore.identity;

import java.util.UUID;
import javax.sql.DataSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

/** Personas y perfiles de los escenarios de CU-19 ({@code seed/cu-19.sql}). */
public final class AccessData {

    private AccessData() {}

    /** Deja solo los perfiles iniciales, como recién instalado: hoy solo el Administrador tiene permisos. */
    public static void clear(DataSource dataSource) {
        JdbcClient db = JdbcClient.create(dataSource);
        db.sql("""
                truncate identity.account_change, identity.phone_change, identity.code_check,
                    identity.device_request, identity.device_session, identity.device_code_attempt,
                    identity.device, identity.device_code,
                    identity.user_profile, identity.profile_delegation, identity.temporary_password,
                    identity.app_user, identity.branch
                """).update();
        db.sql("""
                delete from identity.profile_permission using identity.profile
                where profile.id = profile_id and code is distinct from 'ADMIN'
                """).update();
        db.sql(
                        "delete from identity.profile_limit using identity.profile where profile.id = profile_id and code is null")
                .update();
        db.sql("delete from identity.profile where code is null").update();
        db.sql("update identity.profile set status = 'ACTIVO' where status <> 'ACTIVO'")
                .update();
    }

    /** Desde ahora tiene un celular conectado: sin él, haber entrado con código no cuenta (specs/009, R23). */
    public static void connectPhone(DataSource dataSource, UUID keycloakSub) {
        JdbcClient.create(dataSource)
                .sql("update identity.app_user set phone_connected_at = now() where keycloak_sub = ?")
                .param(keycloakSub)
                .update();
    }

    public static void load(DataSource dataSource) {
        ResourceDatabasePopulator script = new ResourceDatabasePopulator(new ClassPathResource("seed/cu-19.sql"));
        script.setSqlScriptEncoding("UTF-8");
        script.execute(dataSource);
    }
}
