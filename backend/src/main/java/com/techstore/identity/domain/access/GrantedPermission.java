package com.techstore.identity.domain.access;

/**
 * Permiso que da un perfil.
 *
 * @param sensitive solo vale si la persona entró con el código del celular (FR-025)
 */
public record GrantedPermission(String code, boolean sensitive) {}
