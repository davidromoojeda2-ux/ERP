package com.techstore.identity.application;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.IncompatiblePair;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.application.port.in.system.SyncPermissionCatalogUseCase;
import com.techstore.identity.application.port.out.PermissionCatalogStore;
import com.techstore.identity.application.port.out.PermissionCatalogStore.ProfileRef;
import com.techstore.identity.application.port.out.PermissionCatalogStore.Removed;
import com.techstore.identity.application.port.out.PermissionCatalogStore.Vigent;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Compara los permisos que declara el código con los guardados (research R4). Lo nuevo llega solo a los perfiles
 * iniciales que declara; lo retirado sale de todos. Repetirlo no cambia nada.
 */
@Service
public class SyncPermissionCatalog implements SyncPermissionCatalogUseCase {

    private static final String GRANTED = "Sí";

    private final List<AppModuleDefinition> modules;
    private final PermissionCatalogStore store;
    private final ApplicationEventPublisher events;

    SyncPermissionCatalog(
            List<AppModuleDefinition> modules, PermissionCatalogStore store, ApplicationEventPublisher events) {
        this.modules = List.copyOf(modules);
        this.store = store;
        this.events = events;
    }

    @Override
    @Transactional
    public void execute() {
        requireConsistent();
        store.lock();
        Vigent before = store.vigent();
        Map<ProfileRef, List<FieldChange>> changes = new LinkedHashMap<>();

        for (Removed removed : store.retirePermissions(without(before.permissions(), permissionCodes()))) {
            changes.computeIfAbsent(removed.profile(), profile -> new ArrayList<>())
                    .add(new FieldChange(removed.moduleName() + ": " + removed.label(), GRANTED, null));
        }
        store.retireModules(without(before.modules(), moduleCodes()));
        modules.forEach(store::save);
        Map<InitialProfile, ProfileRef> initialProfiles = store.initialProfiles();
        for (AppModuleDefinition module : modules) {
            grantNew(module, before, initialProfiles, changes);
        }

        store.markChanged(changes.keySet().stream().map(ProfileRef::id).collect(Collectors.toSet()));
        changes.forEach(this::publish);
    }

    private void grantNew(
            AppModuleDefinition module,
            Vigent before,
            Map<InitialProfile, ProfileRef> initialProfiles,
            Map<ProfileRef, List<FieldChange>> changes) {
        boolean knownModule = before.permissions().contains(module.view().code());
        for (PermissionDefinition permission : module.permissions()) {
            if (before.permissions().contains(permission.code())) {
                continue;
            }
            for (InitialProfile initial : InitialProfile.values()) {
                ProfileRef profile = initialProfiles.get(initial);
                if (permission.initialProfiles().contains(initial) && mayReceive(profile, module, knownModule)) {
                    store.grant(profile.id(), permission.code());
                    changes.computeIfAbsent(profile, key -> new ArrayList<>())
                            .add(new FieldChange(module.name() + ": " + permission.label(), null, GRANTED));
                }
            }
        }
    }

    /** Si la tienda le quitó el módulo a ese perfil, una acción nueva no se lo devuelve (RN-24). */
    private boolean mayReceive(ProfileRef profile, AppModuleDefinition module, boolean knownModule) {
        return !knownModule || store.hasPermission(profile.id(), module.view().code());
    }

    private void publish(ProfileRef profile, List<FieldChange> changes) {
        events.publishEvent(new ProfileChanged(
                Uuid7.next(),
                Instant.now(),
                Actor.system(),
                profile.id(),
                profile.name(),
                ProfileChanged.Kind.CATALOG,
                null,
                changes));
    }

    private void requireConsistent() {
        Set<String> codes = permissionCodes();
        int declared = modules.stream().mapToInt(m -> m.permissions().size()).sum();
        if (moduleCodes().size() != modules.size() || codes.size() != declared) {
            throw new IllegalStateException("Dos módulos declaran el mismo código");
        }
        for (AppModuleDefinition module : modules) {
            for (IncompatiblePair pair : module.incompatiblePairs()) {
                if (!codes.contains(pair.first()) || !codes.contains(pair.second())) {
                    throw new IllegalStateException(module.code() + " tiene un par con un permiso que no existe");
                }
            }
        }
    }

    private Set<String> moduleCodes() {
        return modules.stream().map(AppModuleDefinition::code).collect(Collectors.toSet());
    }

    private Set<String> permissionCodes() {
        return modules.stream()
                .flatMap(module -> module.permissions().stream())
                .map(PermissionDefinition::code)
                .collect(Collectors.toSet());
    }

    private static Set<String> without(Set<String> all, Set<String> some) {
        Set<String> rest = new HashSet<>(all);
        rest.removeAll(some);
        return rest;
    }
}
