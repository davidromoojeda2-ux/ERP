package com.techstore.catalog.infrastructure.config;

import static com.techstore.identity.api.InitialProfile.ADMIN;
import static com.techstore.identity.api.InitialProfile.COMPRADOR;

import com.techstore.catalog.api.CatalogPermissions;
import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.api.PermissionAction;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.pricing.api.PricingPermissions;
import java.util.List;
import java.util.Set;

/**
 * Lo que Catálogo agrega a la pantalla de perfiles y al menú (research R20). Todavía no se publica: aparecerá con su
 * primera pantalla (T039).
 */
public final class CatalogModule {

    private static final int MENU_ORDER = 10;

    private CatalogModule() {}

    public static AppModuleDefinition definition() {
        return new AppModuleDefinition(
                "catalog",
                "Catálogo",
                PackageCode.BASIC,
                null,
                MENU_ORDER,
                List.of(
                        permission(CatalogPermissions.PRODUCT_VIEW, PermissionAction.VIEW, "Ver", ADMIN, COMPRADOR),
                        permission(
                                CatalogPermissions.PRODUCT_CREATE, PermissionAction.CREATE, "Crear", ADMIN, COMPRADOR),
                        permission(CatalogPermissions.PRODUCT_EDIT, PermissionAction.EDIT, "Editar", ADMIN, COMPRADOR),
                        permission(CatalogPermissions.PRODUCT_DELETE, PermissionAction.DELETE, "Eliminar", ADMIN),
                        permission(
                                CatalogPermissions.PRODUCT_EXPORT,
                                PermissionAction.EXPORT,
                                "Exportar",
                                ADMIN,
                                COMPRADOR),
                        permission(PricingPermissions.PRICE_EDIT, PermissionAction.OWN, "Cambiar precios", ADMIN),
                        permission(
                                CatalogPermissions.PRODUCT_COST_VIEW,
                                PermissionAction.OWN,
                                "Ver costo y ganancia",
                                ADMIN),
                        permission(
                                CatalogPermissions.WARRANTY_POLICY_EDIT,
                                PermissionAction.OWN,
                                "Cambiar garantías",
                                ADMIN)),
                Set.of(),
                List.of());
    }

    private static PermissionDefinition permission(
            String code, PermissionAction action, String label, InitialProfile... profiles) {
        return new PermissionDefinition(code, action, label, false, false, Set.of(profiles));
    }
}
