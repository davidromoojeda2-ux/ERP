package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Status;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.Set;
import java.util.UUID;
import org.hibernate.annotations.Immutable;

/** Solo lectura en H1. */
@Entity
@Immutable
@Table(schema = "identity", name = "app_user")
class AppUserEntity {

    @Id
    private UUID id;

    @Column(nullable = false)
    private UUID keycloakSub;

    @Column(nullable = false)
    private String displayName;

    @Enumerated(EnumType.STRING)
    private Status status;

    @ManyToMany
    @JoinTable(
            schema = "identity",
            name = "user_branch",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "branch_id"))
    private Set<BranchEntity> branches;

    AppUser toDomain() {
        return new AppUser(
                id,
                displayName,
                status,
                branches.stream().map(BranchEntity::toDomain).toList());
    }
}
