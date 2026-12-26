package com.techstore.identity.infrastructure.startup;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.techstore.identity.application.port.in.system.SyncPermissionCatalogUseCase;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;

/** Quién pone al día el catálogo y los paquetes: el servidor, no una orden de consola (specs/008). */
class PermissionCatalogStartupTest {

    private final SyncPermissionCatalogUseCase sync = mock();

    @Test
    void theServerSyncsWhenItStarts() throws Exception {
        start();
        verify(sync).execute();
    }

    @Test
    void recoveringTheAdministratorDoesNotChangeThePackages() throws Exception {
        start("--techstore.admin=recuperar", "--techstore.admin.usuario=eparedes");
        verify(sync, never()).execute();
    }

    private void start(String... arguments) throws Exception {
        new PermissionCatalogStartup()
                .syncPermissionCatalogAtStartup(sync)
                .run(new DefaultApplicationArguments(arguments));
    }
}
