package com.techstore.identity.application.port.in;

import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Crea un perfil vacío o con lo mismo que otro (FR-007, CU-19-E9, CU-19-E10). */
public interface CreateProfileUseCase {

    /** @param copyFromId {@code null} si empieza vacío */
    record CreateProfileCommand(String name, UUID copyFromId) {}

    /** @return el código del perfil nuevo */
    @PreAuthorize("hasPermission(null, 'profile:create')")
    UUID execute(CreateProfileCommand command);
}
