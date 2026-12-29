package com.techstore.identity.domain.device;

/** Para qué se usa un equipo (FR-001). */
public enum DeviceUse {
    CAJA("Caja"),
    DEPOSITO("Depósito"),
    CELULAR("Celular de una persona");

    private final String label;

    DeviceUse(String label) {
        this.label = label;
    }

    /** Como se lee en el historial. */
    public String label() {
        return label;
    }
}
