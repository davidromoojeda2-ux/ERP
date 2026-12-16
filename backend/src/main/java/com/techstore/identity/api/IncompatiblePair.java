package com.techstore.identity.api;

/**
 * Dos permisos que conviene no dar a la misma persona. La pantalla avisa; no lo impide.
 *
 * @param label por qué, en una frase
 */
public record IncompatiblePair(String first, String second, String label) {}
