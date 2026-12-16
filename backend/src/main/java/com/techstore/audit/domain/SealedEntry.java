package com.techstore.audit.domain;

/** Entrada con su lugar en la cadena. {@code hash} depende de todos los datos y de la entrada anterior. */
public record SealedEntry(long seq, AuditEntry entry, int keyId, String previousHash, String hash) {}
