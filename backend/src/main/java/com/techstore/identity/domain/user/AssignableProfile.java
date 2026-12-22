package com.techstore.identity.domain.user;

import java.util.UUID;

/**
 * Lo que hace falta saber de un perfil para asignarlo.
 *
 * @param administrator si es el perfil inicial Administrador; se decide por su código, nunca por el nombre
 */
public record AssignableProfile(UUID id, String name, boolean administrator, boolean active) {}
