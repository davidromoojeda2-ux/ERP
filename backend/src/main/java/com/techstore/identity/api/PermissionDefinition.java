package com.techstore.identity.api;

import java.util.Set;
import java.util.regex.Pattern;

/**
 * Permiso que declara un módulo.
 *
 * @param code {@code recurso:acción}
 * @param label como se lee en la pantalla de perfiles
 * @param sensitive acceso delicado: pide el código del celular (FR-024)
 * @param administratorOnly ningún otro perfil puede tenerlo
 * @param initialProfiles a cuáles llega de fábrica
 */
public record PermissionDefinition(
        String code,
        PermissionAction action,
        String label,
        boolean sensitive,
        boolean administratorOnly,
        Set<InitialProfile> initialProfiles) {

    private static final Pattern CODE = Pattern.compile("[a-z][a-z_]*(:[a-z][a-z_]*)+");

    public PermissionDefinition {
        initialProfiles = Set.copyOf(initialProfiles);
        if (!CODE.matcher(code).matches()) {
            throw new IllegalArgumentException(code + " no tiene la forma recurso:acción");
        }
        if (administratorOnly && !Set.of(InitialProfile.ADMIN).containsAll(initialProfiles)) {
            throw new IllegalArgumentException(code + " es solo del Administrador");
        }
    }
}
