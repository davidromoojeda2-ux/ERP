package com.techstore.identity.infrastructure.persistence;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.Repository;

interface AppUserRepository extends Repository<AppUserEntity, UUID> {

    /** Usuario y sucursales en una sola consulta. */
    @EntityGraph(attributePaths = "branches")
    Optional<AppUserEntity> findByKeycloakSub(UUID keycloakSub);
}
