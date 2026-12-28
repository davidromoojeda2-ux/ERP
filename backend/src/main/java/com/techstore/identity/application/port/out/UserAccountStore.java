package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserRow;
import com.techstore.identity.domain.user.AssignableProfile;
import com.techstore.identity.domain.user.AssignmentPlan.Row;
import com.techstore.identity.domain.user.PersonData;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Cuentas, sus datos y sus perfiles en PostgreSQL (data-model.md {@code app_user}, {@code user_profile}). */
public interface UserAccountStore {

    /** La cuenta que creó esa clave, con la huella de lo que se pidió (research R12). */
    record CreatedWithKey(UUID userId, String fingerprint) {}

    /** Lo que hace falta de una cuenta para cambiarla. */
    record Account(
            UUID id,
            UUID keycloakSub,
            String username,
            PersonData data,
            boolean active,
            boolean phoneConnected,
            long version,
            String updatedByName,
            Instant updatedAt) {}

    /**
     * Una cuenta nueva con su perfil y el vencimiento de su contraseña temporal.
     *
     * @param createdBy {@code null} si la creó el equipo técnico
     */
    record NewAccount(
            UUID id,
            UUID keycloakSub,
            String username,
            PersonData data,
            String searchKey,
            UUID creationKey,
            String fingerprint,
            Set<Row> rows,
            UUID createdBy,
            Instant now,
            Instant passwordExpiresAt) {

        public NewAccount {
            rows = Set.copyOf(rows);
        }
    }

    /**
     * Qué abre un conjunto de perfiles.
     *
     * @param sensitive si alguno trae un acceso delicado (FR-024)
     */
    record ProfilesAccess(List<MenuModule> modules, boolean sensitive) {

        public ProfilesAccess {
            modules = List.copyOf(modules);
        }
    }

    /**
     * Qué puede ver quien busca.
     *
     * @param allUsers el Administrador ve a todos, también a quien aún no tiene perfil
     * @param branches si no, solo a quien tiene un perfil en estas
     * @param withAccountData con {@code user:view}: usuario, estado y último ingreso (FR-034)
     */
    record Visibility(boolean allUsers, Set<UUID> branches, boolean withAccountData) {

        public Visibility {
            branches = Set.copyOf(branches);
        }
    }

    /**
     * @param text sin tildes ni mayúsculas, o {@code null}
     * @param lockedSubs cuentas que Keycloak tiene bloqueadas ahora (research R15)
     */
    record SearchQuery(String text, UUID branchId, Visibility visibility, Set<UUID> lockedSubs, int page, int size) {

        public SearchQuery {
            lockedSubs = Set.copyOf(lockedSubs);
        }
    }

    record SearchResult(List<UserRow> rows, int total) {

        public SearchResult {
            rows = List.copyOf(rows);
        }
    }

    Optional<CreatedWithKey> findByCreationKey(UUID creationKey);

    /** También entre las cuentas de baja (FR-015). */
    boolean usernameExists(String username);

    /** Todos los perfiles, también los inactivos. */
    Map<UUID, AssignableProfile> assignableProfiles();

    /** Todas las sucursales. */
    Set<UUID> branchIds();

    /** @throws com.techstore.shared.error.BusinessException {@code USERNAME_TAKEN} si otro la creó antes */
    void insert(NewAccount account);

    Optional<Account> find(UUID userId);

    boolean isActive(UUID userId);

    Set<Row> rowsOf(UUID userId);

    /** Reemplaza los perfiles y sube la versión. */
    void replaceRows(UUID userId, Set<Row> rows, UUID actorId, Instant now);

    /** Corrige nombre y correo y sube la versión. */
    void updateData(UUID userId, PersonData data, String searchKey, UUID actorId, Instant now);

    /** Lo que abren estos perfiles, solo si están activos. */
    ProfilesAccess accessOf(Set<UUID> profileIds);

    /** Si tiene asignado algún acceso delicado, aunque hoy no abra nada (FR-024, FR-028). */
    boolean hasSensitiveAccess(UUID userId);

    /** De baja: sin designación, con sus sesiones cortadas y sus perfiles guardados (FR-020). */
    void deactivate(UUID userId, UUID actorId, Instant now);

    /** Activa otra vez; ninguna sesión anterior revive (research R14). */
    void reactivate(UUID userId, UUID actorId, Instant now);

    /** Nombre de cada perfil y de cada sucursal, por id. */
    Map<UUID, String> names(Set<UUID> ids);

    UserSummary summary(UUID userId);

    SearchResult search(SearchQuery query);

    /** Si la persona está entre las que puede ver quien busca. */
    boolean isVisible(UUID userId, Visibility visibility);

    /** Cuentas cuya contraseña temporal venció (research R13). */
    List<Expired> expiredTemporaryPasswords(Instant now);

    /** Solo la que venció en ese momento: pudieron darle otra mientras tanto. */
    void forgetTemporaryPassword(UUID userId, Instant dueAt);

    /** Registra una contraseña temporal nueva para la cuenta; reemplaza la anterior. */
    void saveTemporaryPassword(UUID userId, Instant issuedAt, Instant expiresAt);

    /** Hay alguna persona activa con el perfil Administrador (research R18). */
    boolean anyActiveAdministrator();

    /** Lo mismo, sin contar a esta persona (RN-25). */
    boolean anotherActiveAdministrator(UUID userId);

    /** El Administrador activo con ese usuario, si existe. */
    Optional<Account> findActiveAdministrator(String username);

    record Expired(UUID userId, UUID keycloakSub, Instant dueAt) {}
}
