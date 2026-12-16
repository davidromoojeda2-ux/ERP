package com.techstore.audit.domain;

/** Un dato que cambió, con nombres que una persona entiende. */
public record Change(String field, String before, String after) {}
