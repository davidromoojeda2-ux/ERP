package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import org.hibernate.annotations.Immutable;

/** Solo lectura en H1. */
@Entity
@Immutable
@Table(schema = "identity", name = "branch")
class BranchEntity {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    private Status status;

    Branch toDomain() {
        return new Branch(id, name, status);
    }
}
