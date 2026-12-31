package com.techstore.identity.api;

import static com.techstore.identity.api.PermissionAction.APPROVE;
import static com.techstore.identity.api.PermissionAction.CREATE;
import static com.techstore.identity.api.PermissionAction.EDIT;
import static com.techstore.identity.api.PermissionAction.OWN;
import static com.techstore.identity.api.PermissionAction.VIEW;

import java.util.List;
import java.util.Set;

/** Permisos de identity (docs/02 §3.2, specs/007 FR-038, specs/009 FR-031). */
public final class IdentityPermissions {

    /** Ver su nombre y sus sucursales: todo usuario activo. */
    public static final String SELF_VIEW = "self:view";

    /** Cambiar su contraseña y su celular: todo usuario activo (specs/009, R30). */
    public static final String SELF_EDIT = "self:edit";

    /** Cerrar su sesión: toda sesión autenticada, también la de un usuario desactivado. */
    public static final String SESSION_CLOSE = "session:close";

    public static final String USER_VIEW = "user:view";
    public static final String USER_CREATE = "user:create";

    /** Datos, contraseña, celular y desbloqueo. */
    public static final String USER_EDIT = "user:edit";

    /** Dar de baja y reactivar. */
    public static final String USER_DEACTIVATE = "user:deactivate";

    public static final String USER_REVOKE_SESSIONS = "user:revoke_sessions";

    public static final String PROFILE_VIEW = "profile:view";
    public static final String PROFILE_CREATE = "profile:create";
    public static final String PROFILE_EDIT = "profile:edit";
    public static final String PROFILE_DEACTIVATE = "profile:deactivate";
    public static final String PROFILE_ASSIGN = "profile:assign";

    public static final String DEVICE_VIEW = "device:view";

    /** Generar y anular códigos de registro. */
    public static final String DEVICE_CREATE = "device:create";

    /** Aprobar y rechazar. */
    public static final String DEVICE_APPROVE = "device:approve";

    /** Quitar un equipo desde lejos. */
    public static final String DEVICE_REVOKE = "device:revoke";

    /** Registrarse y ver cómo va: lo tiene el equipo que probó su clave, nunca una persona (specs/009, research R4). */
    public static final String DEVICE_ENROLL = "device:enroll";

    /** Solo el Administrador designa quién administra perfiles (RF-SEC-20). */
    public static final String PROFILE_DELEGATE = "profile:delegate";

    private static final String GROUP = "Administración";

    private static final AppModuleDefinition USERS = new AppModuleDefinition(
            "users",
            "Usuarios",
            PackageCode.BASIC,
            GROUP,
            140,
            List.of(
                    sensitive(USER_VIEW, VIEW, "Ver"),
                    sensitive(USER_CREATE, CREATE, "Crear"),
                    sensitive(USER_EDIT, EDIT, "Editar"),
                    sensitive(USER_DEACTIVATE, OWN, "Dar de baja"),
                    sensitive(USER_REVOKE_SESSIONS, OWN, "Cerrar sesiones")),
            Set.of(),
            List.of());

    private static final AppModuleDefinition PROFILES = new AppModuleDefinition(
            "profiles",
            "Perfiles y permisos",
            PackageCode.BASIC,
            GROUP,
            150,
            List.of(
                    sensitive(PROFILE_VIEW, VIEW, "Ver"),
                    sensitive(PROFILE_CREATE, CREATE, "Crear"),
                    sensitive(PROFILE_EDIT, EDIT, "Editar"),
                    sensitive(PROFILE_DEACTIVATE, OWN, "Desactivar perfiles"),
                    sensitive(PROFILE_ASSIGN, OWN, "Asignar perfiles"),
                    new PermissionDefinition(
                            PROFILE_DELEGATE, OWN, "Designar a otros", true, true, Set.of(InitialProfile.ADMIN))),
            Set.of(),
            List.of());

    private static final AppModuleDefinition DEVICES = new AppModuleDefinition(
            "devices",
            "Dispositivos",
            PackageCode.BASIC,
            GROUP,
            160,
            List.of(
                    sensitive(DEVICE_VIEW, VIEW, "Ver"),
                    sensitive(DEVICE_CREATE, CREATE, "Crear"),
                    sensitive(DEVICE_APPROVE, APPROVE, "Aprobar"),
                    sensitive(DEVICE_REVOKE, OWN, "Quitar equipos")),
            Set.of(),
            List.of());

    private IdentityPermissions() {}

    /** Módulos que identity agrega al catálogo. */
    public static List<AppModuleDefinition> modules() {
        return List.of(USERS, PROFILES, DEVICES);
    }

    /** Todo lo de Administración es delicado (FR-024). */
    private static PermissionDefinition sensitive(String code, PermissionAction action, String label) {
        return new PermissionDefinition(code, action, label, true, false, Set.of(InitialProfile.ADMIN));
    }
}
