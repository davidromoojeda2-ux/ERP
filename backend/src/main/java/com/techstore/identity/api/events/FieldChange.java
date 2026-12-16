package com.techstore.identity.api.events;

/** Un dato que cambió, con nombres que una persona entiende. Nunca contraseñas, códigos ni claves. */
public record FieldChange(String field, String before, String after) {}
