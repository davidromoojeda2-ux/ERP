package com.techstore.identity.infrastructure.startup;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.system.SyncPermissionCatalogUseCase;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Publica los módulos de identity y pone al día el catálogo al arrancar. Si falla, el servidor no arranca. Las órdenes
 * de consola no lo tocan: usarían sus propios paquetes y cambiarían los del servidor en marcha.
 */
@Configuration(proxyBeanMethods = false)
class PermissionCatalogStartup {

    @Bean
    AppModuleDefinition usersModule() {
        return IdentityPermissions.modules().get(0);
    }

    @Bean
    AppModuleDefinition profilesModule() {
        return IdentityPermissions.modules().get(1);
    }

    @Bean
    AppModuleDefinition devicesModule() {
        return IdentityPermissions.modules().get(2);
    }

    @Bean
    ApplicationRunner syncPermissionCatalogAtStartup(SyncPermissionCatalogUseCase sync) {
        return arguments -> {
            if (!arguments.containsOption(AdminAccountCommand.OPTION)) {
                sync.execute();
            }
        };
    }
}
