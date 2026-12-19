package com.techstore.shared.error;

/** Qué clase de error es; la capa web decide el estado HTTP. */
public enum ErrorKind {
    FORBIDDEN,
    NOT_FOUND,
    CONFLICT,
    INVALID,
    UNAVAILABLE
}
