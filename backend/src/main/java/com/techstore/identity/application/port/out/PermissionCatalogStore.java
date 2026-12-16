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

    /** Códigos de módulos y permisos vigentes. */
    Vigent vigent();

    /** Agrega o actualiza el módulo y sus permisos, y los deja vigentes. */
    void save(AppModuleDefinition module);

    /** Retira estos permisos y los quita de los perfiles. Devuelve de cuáles. */
    List<Removed> retirePermissions(Set<String> codes);

    void retireModules(Set<String> codes);

    Map<InitialProfile, ProfileRef> initialProfiles();

    boolean hasPermission(UUID profileId, String permission);

    void grant(UUID profileId, String permission);

    /** Sube la versión de los perfiles que cambiaron, con el sistema como autor. */
    void markChanged(Set<UUID> profileIds);

    /** Lo que había antes de sincronizar. */
    record Vigent(Set<String> modules, Set<String> permissions) {

        public Vigent {
            modules = Set.copyOf(modules);
            permissions = Set.copyOf(permissions);
        }
    }

    /** Perfil con el nombre que tiene ahora. */
    record ProfileRef(UUID id, String name) {}

    /** Permiso que salió de un perfil. */
    record Removed(ProfileRef profile, String moduleName, String label) {}
}
