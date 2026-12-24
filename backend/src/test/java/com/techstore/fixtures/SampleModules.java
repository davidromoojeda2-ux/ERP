package com.techstore.fixtures;

import static com.techstore.identity.api.InitialProfile.ADMIN;
import static com.techstore.identity.api.InitialProfile.ALMACENERO;
import static com.techstore.identity.api.InitialProfile.CAJERO;
import static com.techstore.identity.api.InitialProfile.COMPRADOR;
import static com.techstore.identity.api.InitialProfile.CONTADOR;
import static com.techstore.identity.api.InitialProfile.GERENTE;
import static com.techstore.identity.api.InitialProfile.RRHH;
import static com.techstore.identity.api.InitialProfile.SUPERVISOR;
import static com.techstore.identity.api.InitialProfile.VENDEDOR;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.IncompatiblePair;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.LimitType;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.api.PermissionAction;
import com.techstore.identity.api.PermissionDefinition;
import java.util.List;
import java.util.Set;

/**
 * Módulos que todavía no existen, con las acciones y perfiles del prototipo aprobado. Sirven para probar los
 * escenarios de specs/007; nunca llegan al servidor publicado (research R4).
 */
public final class SampleModules {

    public static final AppModuleDefinition CATALOG = new AppModuleDefinition(
            "catalog",
            "Catálogo",
            PackageCode.BASIC,
            null,
            10,
            List.of(
                    normal("product:view", PermissionAction.VIEW, "Ver", ADMIN, COMPRADOR),
                    normal("product:create", PermissionAction.CREATE, "Crear", ADMIN, COMPRADOR),
                    normal("product:edit", PermissionAction.EDIT, "Editar", ADMIN, COMPRADOR),
                    normal("product:delete", PermissionAction.DELETE, "Eliminar", ADMIN),
                    normal("product:export", PermissionAction.EXPORT, "Exportar", ADMIN, COMPRADOR),
                    normal("price:change", PermissionAction.OWN, "Cambiar precios", ADMIN)),
            Set.of(),
            List.of());

    public static final AppModuleDefinition INVENTORY = new AppModuleDefinition(
            "inventory",
            "Inventario",
            PackageCode.BASIC,
            null,
            20,
            List.of(
                    normal("stock:view", PermissionAction.VIEW, "Ver", GERENTE, SUPERVISOR, ALMACENERO, COMPRADOR),
                    normal("stock:create", PermissionAction.CREATE, "Crear", ALMACENERO),
                    normal("stock:edit", PermissionAction.EDIT, "Editar"),
                    normal("stock:approve", PermissionAction.APPROVE, "Aprobar", GERENTE),
                    normal("stock:export", PermissionAction.EXPORT, "Exportar"),
                    normal("stock:transfer", PermissionAction.OWN, "Transferir entre almacenes", ALMACENERO)),
            Set.of(),
            List.of());

    public static final AppModuleDefinition PURCHASING = new AppModuleDefinition(
            "purchasing",
            "Compras",
            PackageCode.PURCHASING,
            null,
            30,
            List.of(
                    normal("purchase:view", PermissionAction.VIEW, "Ver", GERENTE, ALMACENERO, COMPRADOR),
                    normal("purchase:create", PermissionAction.CREATE, "Crear", COMPRADOR),
                    normal("purchase:edit", PermissionAction.EDIT, "Editar", COMPRADOR),
                    normal("purchase:void", PermissionAction.VOID, "Anular"),
                    normal("purchase:approve", PermissionAction.APPROVE, "Aprobar", GERENTE, COMPRADOR),
                    normal("purchase:receive", PermissionAction.OWN, "Recibir mercadería", ALMACENERO)),
            Set.of(LimitType.PO_APPROVAL_AMOUNT),
            List.of(new IncompatiblePair(
                    "purchase:create",
                    "purchase:approve",
                    "Puede crear una compra y aprobarla sin que nadie más la vea")));

    public static final AppModuleDefinition SALES = new AppModuleDefinition(
            "sales",
            "Ventas",
            PackageCode.BASIC,
            null,
            40,
            List.of(
                    normal("sale:view", PermissionAction.VIEW, "Ver", GERENTE, SUPERVISOR, CAJERO, VENDEDOR),
                    normal("sale:create", PermissionAction.CREATE, "Crear", CAJERO),
                    normal("sale:void", PermissionAction.VOID, "Anular", SUPERVISOR),
                    normal("sale:print", PermissionAction.PRINT, "Imprimir", SUPERVISOR, CAJERO),
                    normal("sale:discount", PermissionAction.OWN, "Dar descuentos", CAJERO),
                    normal("sale:authorize", PermissionAction.OWN, "Autorizar descuentos", GERENTE, SUPERVISOR)),
            Set.of(LimitType.DISCOUNT_PCT, LimitType.VOID_AMOUNT, LimitType.RETURN_AMOUNT),
            List.of());

    public static final AppModuleDefinition CUSTOMERS = new AppModuleDefinition(
            "customers",
            "Clientes",
            PackageCode.BASIC,
            null,
            60,
            List.of(
                    normal("customer:view", PermissionAction.VIEW, "Ver", SUPERVISOR, CAJERO),
                    normal("customer:create", PermissionAction.CREATE, "Crear", CAJERO),
                    normal("customer:edit", PermissionAction.EDIT, "Editar"),
                    normal("customer:delete", PermissionAction.DELETE, "Eliminar"),
                    normal("customer:export", PermissionAction.EXPORT, "Exportar")),
            Set.of(),
            List.of());

    public static final AppModuleDefinition FINANCE = new AppModuleDefinition(
            "finance",
            "Finanzas",
            PackageCode.FINANCE_PAYROLL,
            null,
            110,
            List.of(
                    sensitive("finance:view", PermissionAction.VIEW, "Ver", CONTADOR),
                    sensitive("finance:create", PermissionAction.CREATE, "Crear", CONTADOR),
                    sensitive("finance:approve", PermissionAction.APPROVE, "Aprobar", CONTADOR),
                    sensitive("finance:export", PermissionAction.EXPORT, "Exportar", CONTADOR)),
            Set.of(),
            List.of());

    public static final AppModuleDefinition STAFF = new AppModuleDefinition(
            "staff",
            "Personal y remuneraciones",
            PackageCode.FINANCE_PAYROLL,
            null,
            120,
            List.of(
                    sensitive("staff:view", PermissionAction.VIEW, "Ver", GERENTE, CONTADOR, RRHH),
                    sensitive("staff:create", PermissionAction.CREATE, "Crear", RRHH),
                    sensitive("staff:edit", PermissionAction.EDIT, "Editar", RRHH),
                    sensitive("staff:approve", PermissionAction.APPROVE, "Aprobar", GERENTE),
                    sensitive("staff:export", PermissionAction.EXPORT, "Exportar", CONTADOR, RRHH)),
            Set.of(),
            List.of());

    public static final List<AppModuleDefinition> ALL =
            List.of(CATALOG, INVENTORY, PURCHASING, SALES, CUSTOMERS, FINANCE, STAFF);

    private SampleModules() {}

    private static PermissionDefinition normal(
            String code, PermissionAction action, String label, InitialProfile... initialProfiles) {
        return new PermissionDefinition(code, action, label, false, false, Set.of(initialProfiles));
    }

    private static PermissionDefinition sensitive(
            String code, PermissionAction action, String label, InitialProfile... initialProfiles) {
        return new PermissionDefinition(code, action, label, true, false, Set.of(initialProfiles));
    }
}
