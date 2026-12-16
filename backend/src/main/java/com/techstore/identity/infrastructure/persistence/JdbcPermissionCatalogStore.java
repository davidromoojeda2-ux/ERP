package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.identity.application.port.out.PermissionCatalogStore;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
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
    public Vigent vigent() {
        return new Vigent(
                db.sql("select code from identity.app_module where retired_at is null")
                        .query(String.class)
                        .set(),
                db.sql("select code from identity.permission where retired_at is null")
                        .query(String.class)
                        .set());
    }

    @Override
    public void save(AppModuleDefinition module) {
        db.sql("""
                insert into identity.app_module (code, name, menu_group, menu_order)
                values (:code, :name, :menuGroup, :menuOrder)
                on conflict (code) do update set name = excluded.name, menu_group = excluded.menu_group,
                    menu_order = excluded.menu_order, retired_at = null
                """)
                .param("code", module.code())
                .param("name", module.name())
                .param("menuGroup", module.menuGroup())
                .param("menuOrder", module.menuOrder())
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
    public List<Removed> retirePermissions(Set<String> codes) {
        if (codes.isEmpty()) {
            return List.of();
        }
        db.sql("update identity.permission set retired_at = now() where code in (:codes)")
                .param("codes", codes)
                .update();
        return db.sql("""
                        with removed as (
                            delete from identity.profile_permission where permission_code in (:codes)
                            returning profile_id, permission_code
                        )
                        select profile.id, profile.name, app_module.name as module_name, permission.label
                        from removed
                        join identity.profile on profile.id = removed.profile_id
                        join identity.permission on permission.code = removed.permission_code
                        join identity.app_module on app_module.code = permission.module_code
                        order by profile.name, app_module.menu_order, permission.position
                        """)
                .param("codes", codes)
                .query((rs, row) -> new Removed(
                        new ProfileRef(rs.getObject("id", UUID.class), rs.getString("name")),
                        rs.getString("module_name"),
                        rs.getString("label")))
                .list();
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
