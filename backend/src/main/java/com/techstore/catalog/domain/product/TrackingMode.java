package com.techstore.catalog.domain.product;

/** Cómo se controla cada unidad: sin serie, con serie, con un IMEI o con dos (FR-008). */
public enum TrackingMode {
    NONE,
    SERIAL,
    IMEI,
    DUAL_IMEI
}
