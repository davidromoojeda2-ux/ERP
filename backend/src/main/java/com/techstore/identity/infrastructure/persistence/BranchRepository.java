package com.techstore.identity.infrastructure.persistence;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

interface BranchRepository extends Repository<BranchEntity, UUID> {

    /** Las de sus perfiles activos; todas si el perfil no lleva sucursal, como el del Administrador (FR-018). */
    @Query(nativeQuery = true, value = """
            select distinct branch.*
            from identity.user_profile
            join identity.profile on profile.id = user_profile.profile_id and profile.status = 'ACTIVO'
            join identity.branch on user_profile.branch_id is null or user_profile.branch_id = branch.id
            where user_profile.user_id = :userId
            """)
    List<BranchEntity> findByUser(@Param("userId") UUID userId);
}
