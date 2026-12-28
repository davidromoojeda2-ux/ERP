package com.techstore.identity.api;

/**
 * Dos permisos que conviene no dar a la misma persona. La pantalla avisa; no lo impide.
 *
 * @param label completa «la misma persona podrá…»: {@code crear y aprobar órdenes de compra} (CU-19-E30)
 */
public record IncompatiblePair(String first, String second, String label) {}
