package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.PermissionCatalogStore;
import javax.sql.DataSource;
import org.springframework.jdbc.core.simple.JdbcClient;

/** El catálogo guardado, sin arrancar el servidor. */
public final class CatalogStoreData {

    private CatalogStoreData() {}

    public static PermissionCatalogStore of(DataSource dataSource) {
        return new JdbcPermissionCatalogStore(JdbcClient.create(dataSource));
    }
}
