package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.LimitType;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.identity.application.port.out.PermissionCatalogStore;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcPermissionCatalogStore implements PermissionCatalogStore {

    private final JdbcClient db;

    JdbcPermissionCatalogStore(JdbcClient db) {
        this.db = db;
    }

    @Override
    public void lock() {
        db.sql("select pg_advisory_xact_lock(hashtext('identity.access'))")
                .query((rs, row) -> "")
                .list();
    }

    @Override
    public Stored stored() {
        return new Stored(
                codes("select code from identity.app_module where retired_at is null"),
                codes("select code from identity.permission where retired_at is null"),
                codes("select code from identity.permission"),
                availability());
    }

    private Map<String, Boolean> availability() {
        Map<String, Boolean> found = new HashMap<>();
        db.sql("select code, available from identity.app_module")
                .query((RowCallbackHandler) rs -> found.put(rs.getString("code"), rs.getBoolean("available")));
        return found;
    }

    private Set<String> codes(String sql) {
        return db.sql(sql).query(String.class).set();
    }

    @Override
    public void save(AppModuleDefinition module, boolean available) {
        db.sql("""
                insert into identity.app_module (code, name, menu_group, menu_order, package_code, available, limits)
                values (:code, :name, :menuGroup, :menuOrder, :package, :available, string_to_array(:limits, ','))
                on conflict (code) do update set name = excluded.name, menu_group = excluded.menu_group,
                    menu_order = excluded.menu_order, package_code = excluded.package_code,
                    available = excluded.available, limits = excluded.limits, retired_at = null
                """)
                .param("code", module.code())
                .param("name", module.name())
                .param("menuGroup", module.menuGroup())
                .param("menuOrder", module.menuOrder())
                .param("package", module.packageCode().name())
                .param("available", available)
                .param("limits", module.limits().stream().map(LimitType::name).collect(Collectors.joining(",")))
                .update();
        int position = 0;
        for (PermissionDefinition permission : module.permissions()) {
            save(module.code(), permission, position);
            position++;
        }
    }

    private void save(String module, PermissionDefinition permission, int position) {
        db.sql("""
                insert into identity.permission
                    (code, module_code, action, label, position, sensitive, administrator_only)
                values (:code, :module, :action, :label, :position, :sensitive, :administratorOnly)
                on conflict (code) do update set module_code = excluded.module_code, action = excluded.action,
                    label = excluded.label, position = excluded.position, sensitive = excluded.sensitive,
                    administrator_only = excluded.administrator_only, retired_at = null
                """)
                .param("code", permission.code())
                .param("module", module)
                .param("action", permission.action().name())
                .param("label", permission.label())
                .param("position", position)
                .param("sensitive", permission.sensitive())
                .param("administratorOnly", permission.administratorOnly())
                .update();
    }

    @Override
    public List<Holding> retirePermissions(Set<String> codes) {
        if (!codes.isEmpty()) {
            db.sql("update identity.permission set retired_at = now() where code in (:codes)")
                    .param("codes", codes)
                    .update();
        }
        return holders(codes);
    }

    @Override
    public List<Holding> holders(Set<String> codes) {
        if (codes.isEmpty()) {
            return List.of();
        }
        return db.sql("""
                        select profile.id, profile.name, app_module.name as module_name, permission.label,
                            app_module.available
                        from identity.profile_permission
                        join identity.profile on profile.id = profile_permission.profile_id
                        join identity.permission on permission.code = profile_permission.permission_code
                        join identity.app_module on app_module.code = permission.module_code
                        where permission.code in (:codes)
                        order by profile.name, app_module.menu_order, permission.position
                        """).param("codes", codes).query((rs, row) -> holding(rs)).list();
    }

    @Override
    public List<Holding> removeNotAllowed() {
        return db.sql("""
                        with removed as (
                            delete from identity.profile_permission as held
                            using identity.profile, identity.permission
                            where profile.id = held.profile_id and permission.code = held.permission_code
                                and permission.retired_at is null
                                and (permission.administrator_only and profile.code is distinct from :administrator
                                    or not exists (
                                        select 1 from identity.profile_permission as seen
                                        join identity.permission as view on view.code = seen.permission_code
                                        where seen.profile_id = held.profile_id and view.action = 'VIEW'
                                            and view.module_code = permission.module_code and view.retired_at is null
                                    ))
                            returning profile.id, profile.name, permission.module_code, permission.label,
                                permission.position
                        )
                        select removed.id, removed.name, app_module.name as module_name, removed.label,
                            app_module.available
                        from removed
                        join identity.app_module on app_module.code = removed.module_code
                        order by removed.name, app_module.menu_order, removed.position
                        """)
                .param("administrator", InitialProfile.ADMIN.name())
                .query((rs, row) -> holding(rs))
                .list();
    }

    private static Holding holding(ResultSet rs) throws SQLException {
        return new Holding(
                new ProfileRef(rs.getObject("id", UUID.class), rs.getString("name")),
                rs.getString("module_name"),
                rs.getString("label"),
                rs.getBoolean("available"));
    }

    @Override
    public void retireModules(Set<String> codes) {
        if (!codes.isEmpty()) {
            db.sql("update identity.app_module set retired_at = now() where code in (:codes)")
                    .param("codes", codes)
                    .update();
        }
    }

    @Override
    public Map<InitialProfile, ProfileRef> initialProfiles() {
        Map<InitialProfile, ProfileRef> found = new EnumMap<>(InitialProfile.class);
        db.sql("select code, id, name from identity.profile where code is not null")
                .query(rs -> {
                    found.put(
                            InitialProfile.valueOf(rs.getString("code")),
                            new ProfileRef(rs.getObject("id", UUID.class), rs.getString("name")));
                });
        return found;
    }

    @Override
    public boolean hasPermission(UUID profileId, String permission) {
        return db.sql("""
                        select exists (
                            select 1 from identity.profile_permission
                            where profile_id = :profile and permission_code = :permission
                        )
                        """)
                .param("profile", profileId)
                .param("permission", permission)
                .query(Boolean.class)
                .single();
    }

    @Override
    public void grant(UUID profileId, String permission) {
        db.sql("insert into identity.profile_permission (profile_id, permission_code) values (:profile, :permission)")
                .param("profile", profileId)
                .param("permission", permission)
                .update();
    }

    @Override
    public void markChanged(Set<UUID> profileIds) {
        if (!profileIds.isEmpty()) {
            db.sql("""
                    update identity.profile set version = version + 1, updated_at = now(), updated_by = null
                    where id in (:profiles)
                    """).param("profiles", profileIds).update();
        }
    }
}
