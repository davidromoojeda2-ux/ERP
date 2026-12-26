package com.techstore.identity.domain.access;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Módulos que la instalación tiene hoy, con sus acciones, límites y pares que conviene no juntar (FR-008 a FR-010,
 * FR-012). Lo retirado o no contratado no está: para el resto del sistema no existe (RF-LIC-03).
 *
 * @param modules en el orden del menú
 */
public record PermissionCatalog(List<CatalogModule> modules, List<Pair> pairs) {

    private static final String VIEW = "VIEW";

    public PermissionCatalog {
        modules = List.copyOf(modules);
        Set<String> known = modules.stream()
                .flatMap(module -> module.actions().stream())
                .map(Action::code)
                .collect(Collectors.toSet());
        pairs = List.copyOf(pairs.stream()
                .filter(pair -> known.contains(pair.first()) && known.contains(pair.second()))
                .toList());
    }

    /**
     * @param group título que lo agrupa en el menú, o {@code null}
     * @param actions en el orden en que se muestran
     */
    public record CatalogModule(String code, String name, String group, List<Action> actions, List<LimitKind> limits) {

        public CatalogModule {
            actions = List.copyOf(actions);
            limits = List.copyOf(limits);
        }

        /** Tiene alguna de sus acciones encendida y le falta «Ver», que es requisito de las demás (RN-24). */
        boolean lacksView(Set<String> permissions) {
            boolean used = actions.stream().anyMatch(action -> permissions.contains(action.code()));
            return used && actions.stream().noneMatch(a -> a.isView() && permissions.contains(a.code()));
        }
    }

    /**
     * @param kind {@code VIEW}, {@code CREATE}…, como en el contrato
     * @param sensitive pide el código del celular (FR-024)
     */
    public record Action(String code, String kind, String label, boolean sensitive, boolean administratorOnly) {

        boolean isView() {
            return VIEW.equals(kind);
        }
    }

    /** @param label como se lee en el aviso */
    public record Pair(String first, String second, String label) {}

    public boolean hasAll(Collection<String> permissions) {
        return actions().map(Action::code).collect(Collectors.toSet()).containsAll(permissions);
    }

    /** El primer módulo con acciones encendidas sin su «Ver». */
    public Optional<CatalogModule> moduleWithoutView(Set<String> permissions) {
        return modules.stream().filter(module -> module.lacksView(permissions)).findFirst();
    }

    public boolean hasLimit(LimitKind limit) {
        return modules.stream().anyMatch(module -> module.limits().contains(limit));
    }

    /** Las que solo puede tener el Administrador. */
    public Set<String> administratorOnly() {
        return actions().filter(Action::administratorOnly).map(Action::code).collect(Collectors.toUnmodifiableSet());
    }

    /** Las que el Administrador no puede perder (RN-25). */
    public Set<String> administratorKeeps() {
        return modules.stream()
                .filter(module -> AdministratorProfile.MODULES_IT_KEEPS.contains(module.code()))
                .flatMap(module -> module.actions().stream())
                .map(Action::code)
                .collect(Collectors.toUnmodifiableSet());
    }

    /** De estos permisos, los que están en el catálogo y en su orden. */
    public List<Action> actionsIn(Set<String> permissions) {
        return actions().filter(action -> permissions.contains(action.code())).toList();
    }

    /** {@code Compras: Crear}, como se lee en el historial. */
    public String describe(Action action) {
        return modules.stream()
                .filter(module -> module.actions().contains(action))
                .map(module -> module.name() + ": " + action.label())
                .findFirst()
                .orElseThrow();
    }

    /** Avisos de separación de funciones que da este conjunto de permisos (FR-012). */
    public List<String> warnings(Set<String> permissions) {
        return pairs.stream()
                .filter(pair -> permissions.contains(pair.first()) && permissions.contains(pair.second()))
                .map(Pair::label)
                .toList();
    }

    private Stream<Action> actions() {
        return modules.stream().flatMap(module -> module.actions().stream());
    }
}
