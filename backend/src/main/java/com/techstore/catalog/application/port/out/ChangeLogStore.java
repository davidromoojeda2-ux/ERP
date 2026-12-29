package com.techstore.catalog.application.port.out;

import com.techstore.catalog.api.events.CatalogChanged;

/** Historial del catálogo: solo se agrega, nunca se cambia. */
public interface ChangeLogStore {

    void append(CatalogChanged change);
}
