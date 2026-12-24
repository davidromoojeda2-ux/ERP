package com.techstore.identity.application.port.out;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Catálogo guardado y a qué perfiles llega cada permiso. */
public interface PermissionCatalogStore {

    /** Espera a que termine otro cambio de accesos y no deja empezar ninguno hasta cerrar la transacción (R6). */
    void lock();

    Stored stored();

    /** Agrega o actualiza el módulo y sus permisos, y los deja vigentes; {@code available}, si se contrató. */
    void save(AppModuleDefinition module, boolean available);

    /** Retira estos permisos: nadie los puede usar, pero se conserva quién los tenía. Devuelve a esos perfiles. */
    List<Holding> retirePermissions(Set<String> codes);

    /** Perfiles que tienen estos permisos. */
    List<Holding> holders(Set<String> codes);

    /**
     * Quita lo que un perfil ya no puede tener: lo que solo es del Administrador (RN-28) y las acciones de un módulo que
     * no puede ver (RN-24). Devuelve lo que quitó.
     */
    List<Holding> removeNotAllowed();

    void retireModules(Set<String> codes);

    Map<InitialProfile, ProfileRef> initialProfiles();

    boolean hasPermission(UUID profileId, String permission);

    void grant(UUID profileId, String permission);

    /** Sube la versión de los perfiles que cambiaron, con el sistema como autor. */
    void markChanged(Set<UUID> profileIds);

    /**
     * Códigos que había antes de sincronizar; los activos son los que no están retirados.
     *
     * @param availability si cada módulo guardado estaba contratado
     */
    record Stored(
            Set<String> activeModules,
            Set<String> activePermissions,
            Set<String> allPermissions,
            Map<String, Boolean> availability) {

        public Stored {
            activeModules = Set.copyOf(activeModules);
            activePermissions = Set.copyOf(activePermissions);
            allPermissions = Set.copyOf(allPermissions);
            availability = Map.copyOf(availability);
        }
    }

    /** Perfil con el nombre que tiene ahora. */
    record ProfileRef(UUID id, String name) {}

    /** Permiso que tiene un perfil; {@code available}, si su módulo está contratado. */
    record Holding(ProfileRef profile, String moduleName, String label, boolean available) {}
}
