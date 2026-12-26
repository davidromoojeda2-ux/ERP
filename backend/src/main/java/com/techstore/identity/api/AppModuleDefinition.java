package com.techstore.identity.api;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * Lo que un módulo agrega a la pantalla de perfiles y al menú. Cada módulo publica los suyos como beans y
 * {@code identity} los guarda al arrancar (research R4).
 *
 * @param packageCode con cuál se contrata (ADR-028)
 * @param menuGroup título que lo agrupa en el menú, o {@code null}
 * @param permissions en el orden en que se muestran
 * @param limits los que se fijan en este módulo
 */
public record AppModuleDefinition(
        String code,
        String name,
        PackageCode packageCode,
        String menuGroup,
        int menuOrder,
        List<PermissionDefinition> permissions,
        Set<LimitType> limits,
        List<IncompatiblePair> incompatiblePairs) {

    public AppModuleDefinition {
        Objects.requireNonNull(packageCode, "todo módulo pertenece a un paquete");
        permissions = List.copyOf(permissions);
        limits = Set.copyOf(limits);
        incompatiblePairs = List.copyOf(incompatiblePairs);
        Set<String> codes = new HashSet<>();
        Set<InitialProfile> whoSees = viewOf(code, permissions).initialProfiles();
        for (PermissionDefinition permission : permissions) {
            if (!codes.add(permission.code())) {
                throw new IllegalArgumentException(permission.code() + " está repetido");
            }
            if (!whoSees.containsAll(permission.initialProfiles())) {
                throw new IllegalArgumentException(
                        permission.code() + " llega a un perfil que no ve el módulo (RN-24)");
            }
        }
    }

    /** Permiso para ver el módulo: es requisito de los demás (RN-24). */
    public PermissionDefinition view() {
        return viewOf(code, permissions);
    }

    private static PermissionDefinition viewOf(String module, List<PermissionDefinition> permissions) {
        List<PermissionDefinition> views = permissions.stream()
                .filter(permission -> permission.action() == PermissionAction.VIEW)
                .toList();
        if (views.size() != 1) {
            throw new IllegalArgumentException(module + " necesita un solo permiso para ver");
        }
        return views.getFirst();
    }
}
