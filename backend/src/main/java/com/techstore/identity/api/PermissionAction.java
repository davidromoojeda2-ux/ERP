package com.techstore.identity.api;

/** Acción de un permiso. {@code OWN} es propia del módulo, como «Transferir entre almacenes». */
public enum PermissionAction {
    VIEW,
    CREATE,
    EDIT,
    DELETE,
    VOID,
    APPROVE,
    EXPORT,
    PRINT,
    OWN
}
