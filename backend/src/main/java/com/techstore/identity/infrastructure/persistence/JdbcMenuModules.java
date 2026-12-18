package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.out.MenuModules;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcMenuModules implements MenuModules {

    private final JdbcClient db;

    JdbcMenuModules(JdbcClient db) {
        this.db = db;
    }

    @Override
    public List<MenuModule> openedBy(Set<String> permissions) {
        if (permissions.isEmpty()) {
            return List.of();
        }
        return db.sql("""
                        select app_module.code, app_module.name, app_module.menu_group
                        from identity.app_module
                        join identity.permission on permission.module_code = app_module.code
                        where permission.action = 'VIEW' and permission.code in (:permissions)
                            and permission.retired_at is null and app_module.retired_at is null
                        order by app_module.menu_order, app_module.name
                        """)
                .param("permissions", permissions)
                .query((rs, row) ->
                        new MenuModule(rs.getString("code"), rs.getString("name"), rs.getString("menu_group")))
                .list();
    }
}
