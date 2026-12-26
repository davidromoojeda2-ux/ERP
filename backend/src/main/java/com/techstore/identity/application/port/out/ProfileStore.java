package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.profile.Profile;
import com.techstore.identity.domain.profile.ProfileDiff;
import com.techstore.identity.domain.profile.ProfileName;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Perfiles en PostgreSQL. Lee solo lo que está en el catálogo y, al guardar, toca solo lo que cambió: lo retirado o no
 * contratado queda como estaba (specs/008, FR-010).
 */
public interface ProfileStore {

    /**
     * @param initial uno de los doce de fábrica
     * @param changed {@code false} si sigue como llegó
     */
    record StoredProfile(
            Profile profile, boolean initial, long version, boolean changed, String updatedByName, Instant updatedAt) {}

    /** Quien tiene un perfil. */
    record Holder(UUID id, String name, boolean active, boolean phoneConnected) {}

    Optional<StoredProfile> find(UUID profileId);

    /** Lo usa otro perfil, también uno inactivo (FR-007). */
    boolean nameTaken(ProfileName name, UUID exceptProfileId);

    void insert(Profile profile, UUID actorId, Instant now);

    /** Guarda el nombre y las diferencias, y sube la versión. */
    void update(Profile profile, ProfileDiff diff, UUID actorId, Instant now);

    /** Lo activa o desactiva y sube la versión; las asignaciones quedan. */
    void updateStatus(Profile profile, UUID actorId, Instant now);

    /** Todas las personas que lo tienen, por nombre. */
    List<Holder> holders(UUID profileId);

    /** Solo las que lo tienen en alguna de estas sucursales (CU-19-E5). */
    List<Holder> holdersIn(UUID profileId, Set<UUID> branches);
}
