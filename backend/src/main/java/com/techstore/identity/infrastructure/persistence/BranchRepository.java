package com.techstore.identity.infrastructure.persistence;

import java.util.List;
import java.util.UUID;
import org.springframework.data.repository.Repository;

interface BranchRepository extends Repository<BranchEntity, UUID> {

    List<BranchEntity> findAll();
}
