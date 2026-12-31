package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Status;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Immutable;

/** Solo lectura: lo mínimo para saber quién hace la solicitud. */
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

    @Column
    private Instant phoneConnectedAt;

    @Column
    private Instant codeOffAt;

    AppUser toDomain() {
        return new AppUser(id, displayName, status, phoneConnectedAt != null, codeOffAt);
    }
}
