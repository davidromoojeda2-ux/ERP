package com.techstore.identity.application;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.application.port.in.GetPermissionCatalogUseCase;
import com.techstore.identity.application.port.out.CatalogModules;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.access.PermissionCatalog.Pair;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * El catálogo de hoy: los módulos salen de la base, que sabe qué se contrató, y los pares incompatibles, de lo que
 * declara el código (research R4).
 */
@Service
class GetPermissionCatalog implements GetPermissionCatalogUseCase {

    private final CatalogModules modules;
    private final List<Pair> declared;

    GetPermissionCatalog(CatalogModules modules, List<AppModuleDefinition> definitions) {
        this.modules = modules;
        this.declared = definitions.stream()
                .flatMap(definition -> definition.incompatiblePairs().stream())
                .map(pair -> new Pair(pair.first(), pair.second(), pair.label()))
                .toList();
    }

    @Override
    public PermissionCatalog execute() {
        return new PermissionCatalog(modules.all(), declared);
    }
}
