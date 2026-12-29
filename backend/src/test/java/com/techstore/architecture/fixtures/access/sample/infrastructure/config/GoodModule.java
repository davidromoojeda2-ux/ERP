package com.techstore.architecture.fixtures.access.sample.infrastructure.config;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.api.PermissionAction;
import com.techstore.identity.api.PermissionDefinition;
import java.util.List;
import java.util.Set;

/** Declara a quién llega de fábrica cada permiso de su módulo. */
class GoodModule {

    AppModuleDefinition definition() {
        return new AppModuleDefinition(
                "sample",
                "Muestra",
                PackageCode.BASIC,
                null,
                1,
                List.of(new PermissionDefinition(
                        "sample:view", PermissionAction.VIEW, "Ver", false, false, Set.of(InitialProfile.ADMIN))),
                Set.of(),
                List.of());
    }
}
