package com.techstore.audit.domain;

/** Última entrada de la cadena. {@code seal} es {@code null} solo si todavía no hay ninguna. */
public record ChainHead(long seq, String hash, String seal) {

    /** Lo que figura como anterior en la primera entrada. */
    public static final String NO_HASH = "0".repeat(64);

    public static final ChainHead EMPTY = new ChainHead(0, NO_HASH, null);
}
