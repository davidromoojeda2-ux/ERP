package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.access.PermissionCatalog.CatalogModule;
import java.util.List;

/** Módulos vigentes y contratados, con sus acciones y límites. */
public interface CatalogModules {

    /** En el orden del menú. */
    List<CatalogModule> all();
}
