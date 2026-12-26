package com.techstore.identity.application;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.ContractedPackages;
import com.techstore.identity.api.IncompatiblePair;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.application.port.in.system.ModuleAvailabilityChanged;
import com.techstore.identity.application.port.in.system.SyncPermissionCatalogUseCase;
import com.techstore.identity.application.port.out.PermissionCatalogStore;
import com.techstore.identity.application.port.out.PermissionCatalogStore.Holding;
import com.techstore.identity.application.port.out.PermissionCatalogStore.ProfileRef;
import com.techstore.identity.application.port.out.PermissionCatalogStore.Stored;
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
 * iniciales que declara; lo retirado deja de valer en todos y, si vuelve, lo recuperan quienes lo tenían. Después
 * quita lo que un perfil ya no puede tener. Repetirlo no cambia nada.
 *
 * <p>Lo que la instalación no contrató queda guardado y sin efecto, y ningún aviso lo nombra (specs/008, research R2).
 */
@Service
public class SyncPermissionCatalog implements SyncPermissionCatalogUseCase {

    private static final String GRANTED = "Sí";

    private final List<AppModuleDefinition> modules;
    private final ContractedPackages packages;
    private final PermissionCatalogStore store;
    private final ApplicationEventPublisher events;

    SyncPermissionCatalog(
            List<AppModuleDefinition> modules,
            ContractedPackages packages,
            PermissionCatalogStore store,
            ApplicationEventPublisher events) {
        this.modules = List.copyOf(modules);
        this.packages = packages;
        this.store = store;
        this.events = events;
    }

    @Override
    @Transactional
    public void execute() {
        requireConsistent();
        store.lock();
        Stored before = store.stored();
        Changes changes = new Changes();

        // Primero la disponibilidad nueva: de ella depende si lo retirado se puede nombrar
        modules.forEach(module -> store.save(module, contracted(module)));
        store.retirePermissions(without(before.activePermissions(), permissionCodes()))
                .forEach(changes::lost);
        store.retireModules(without(before.activeModules(), moduleCodes()));
        store.holders(returning(before)).forEach(changes::gained);
        Map<InitialProfile, ProfileRef> initialProfiles = store.initialProfiles();
        for (AppModuleDefinition module : modules) {
            grantNew(module, before, initialProfiles, changes);
        }
        store.removeNotAllowed().forEach(changes::lost);

        store.markChanged(changes.profiles.stream().map(ProfileRef::id).collect(Collectors.toSet()));
        changes.visible.forEach(this::publish);
        if (modules.stream().anyMatch(module -> switched(module, before))) {
            events.publishEvent(new ModuleAvailabilityChanged(Uuid7.next(), Instant.now()));
        }
    }

    private boolean contracted(AppModuleDefinition module) {
        return packages.includes(module.packageCode());
    }

    /** Un módulo que ya estaba guardado y se contrató o se dejó de contratar. */
    private boolean switched(AppModuleDefinition module, Stored before) {
        Boolean was = before.availability().get(module.code());
        return was != null && was != contracted(module);
    }

    private void grantNew(
            AppModuleDefinition module,
            Stored before,
            Map<InitialProfile, ProfileRef> initialProfiles,
            Changes changes) {
        boolean knownModule = before.allPermissions().contains(module.view().code());
        for (PermissionDefinition permission : module.permissions()) {
            if (before.allPermissions().contains(permission.code())) {
                continue;
            }
            for (InitialProfile initial : InitialProfile.values()) {
                ProfileRef profile = initialProfiles.get(initial);
                if (permission.initialProfiles().contains(initial) && mayReceive(profile, module, knownModule)) {
                    store.grant(profile.id(), permission.code());
                    changes.gained(new Holding(profile, module.name(), permission.label(), contracted(module)));
                }
            }
        }
    }

    /** Si la tienda le quitó el módulo a ese perfil, una acción nueva no se lo devuelve (RN-24). */
    private boolean mayReceive(ProfileRef profile, AppModuleDefinition module, boolean knownModule) {
        return !knownModule || store.hasPermission(profile.id(), module.view().code());
    }

    private Set<String> returning(Stored before) {
        Set<String> codes = permissionCodes();
        codes.retainAll(without(before.allPermissions(), before.activePermissions()));
        return codes;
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
                .collect(Collectors.toCollection(HashSet::new));
    }

    private static Set<String> without(Set<String> all, Set<String> some) {
        Set<String> rest = new HashSet<>(all);
        rest.removeAll(some);
        return rest;
    }

    /** Perfiles que cambian y, de ellos, lo que se puede contar: lo no contratado no se nombra (RF-LIC-03). */
    private static final class Changes {

        final Set<ProfileRef> profiles = new HashSet<>();
        final Map<ProfileRef, List<FieldChange>> visible = new LinkedHashMap<>();

        void gained(Holding holding) {
            add(holding, null, GRANTED);
        }

        void lost(Holding holding) {
            add(holding, GRANTED, null);
        }

        private void add(Holding holding, String before, String after) {
            profiles.add(holding.profile());
            if (holding.available()) {
                visible.computeIfAbsent(holding.profile(), key -> new ArrayList<>())
                        .add(new FieldChange(holding.moduleName() + ": " + holding.label(), before, after));
            }
        }
    }
}
