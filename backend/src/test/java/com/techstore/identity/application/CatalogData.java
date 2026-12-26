package com.techstore.identity.application;

import com.techstore.fixtures.SampleModules;
import com.techstore.identity.AccessData;
import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.ContractedPackages;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.infrastructure.persistence.CatalogStoreData;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Publica los módulos de ejemplo como si ya estuvieran construidos, y los retira sin dejar rastro. */
public final class CatalogData {

    private CatalogData() {}

    /** Personas de CU-19 con los módulos de ejemplo repartidos a los perfiles iniciales. */
    public static void load(DataSource dataSource) {
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        sync(dataSource, withSamples(), event -> {});
    }

    public static void clear(DataSource dataSource) {
        sync(dataSource, IdentityPermissions.modules(), event -> {});
        JdbcClient db = JdbcClient.create(dataSource);
        db.sql("""
                delete from identity.profile_permission using identity.permission
                where code = permission_code and retired_at is not null
                """).update();
        db.sql("delete from identity.permission where retired_at is not null").update();
        db.sql("delete from identity.app_module where retired_at is not null").update();
        AccessData.clear(dataSource);
    }

    static List<AppModuleDefinition> withSamples() {
        return Stream.concat(IdentityPermissions.modules().stream(), SampleModules.ALL.stream())
                .toList();
    }

    /** Vuelve a arrancar la instalación con otros paquetes contratados. */
    public static void contract(DataSource dataSource, ApplicationEventPublisher events, PackageCode... packages) {
        sync(dataSource, withSamples(), Set.of(packages)::contains, events);
    }

    static void sync(DataSource dataSource, List<AppModuleDefinition> modules, ApplicationEventPublisher events) {
        sync(dataSource, modules, code -> true, events);
    }

    static void sync(
            DataSource dataSource,
            List<AppModuleDefinition> modules,
            ContractedPackages packages,
            ApplicationEventPublisher events) {
        SyncPermissionCatalog useCase =
                new SyncPermissionCatalog(modules, packages, CatalogStoreData.of(dataSource), events);
        new TransactionTemplate(new DataSourceTransactionManager(dataSource))
                .executeWithoutResult(status -> useCase.execute());
    }
}
