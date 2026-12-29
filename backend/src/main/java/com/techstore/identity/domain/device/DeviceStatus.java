package com.techstore.identity.domain.device;

/** Estado guardado de un equipo. {@code RECHAZADO} y {@code QUITADO} son finales. */
public enum DeviceStatus {
    POR_APROBAR("Por aprobar"),
    ACTIVO("Activo"),
    RECHAZADO("Sin acceso"),
    QUITADO("Sin acceso");

    private final String label;

    DeviceStatus(String label) {
        this.label = label;
    }

    /** Como se lee en el historial. */
    public String label() {
        return label;
    }

    /** Lo rechazaron o lo quitaron: para volver necesita un código nuevo y otra clave (FR-014). */
    public boolean isFinal() {
        return this == RECHAZADO || this == QUITADO;
    }
}
