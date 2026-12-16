package com.techstore.identity.infrastructure.startup;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.system.SyncPermissionCatalogUseCase;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Publica los módulos de identity y pone al día el catálogo al arrancar. Si falla, el servidor no arranca. */
@Configuration(proxyBeanMethods = false)
class PermissionCatalogStartup {

    @Bean
    AppModuleDefinition usersModule() {
        return IdentityPermissions.modules().getFirst();
    }

    @Bean
    AppModuleDefinition profilesModule() {
        return IdentityPermissions.modules().getLast();
    }

    @Bean
    ApplicationRunner syncPermissionCatalogAtStartup(SyncPermissionCatalogUseCase sync) {
        return arguments -> sync.execute();
    }
}
