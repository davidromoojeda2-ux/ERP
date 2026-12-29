package com.techstore.catalog.api;

/** Permisos de catalog (docs/02 §3.2, FR-026). */
public final class CatalogPermissions {

    public static final String PRODUCT_VIEW = "product:view";
    public static final String PRODUCT_CREATE = "product:create";

    /** Datos, variantes, fotos, activar y desactivar; también categorías, marcas y atributos. */
    public static final String PRODUCT_EDIT = "product:edit";

    /** Eliminar y recuperar. */
    public static final String PRODUCT_DELETE = "product:delete";

    public static final String PRODUCT_EXPORT = "product:export";

    /** Costo y ganancia (FR-027). */
    public static final String PRODUCT_COST_VIEW = "product_cost:view";

    public static final String WARRANTY_POLICY_EDIT = "warranty_policy:edit";

    private CatalogPermissions() {}
}
