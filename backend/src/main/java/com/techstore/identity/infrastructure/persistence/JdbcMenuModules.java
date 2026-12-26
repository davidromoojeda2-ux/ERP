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
                        select distinct module_code as code, module_name as name, menu_group, menu_order
                        from identity.v_menu_opening
                        where permission_code in (:permissions)
                        order by menu_order, module_name
                        """)
                .param("permissions", permissions)
                .query((rs, row) ->
                        new MenuModule(rs.getString("code"), rs.getString("name"), rs.getString("menu_group")))
                .list();
    }

    @Override
    public List<String> available() {
        // Todo módulo tiene un solo permiso para ver (RN-24)
        return db.sql(
                        "select module_code from identity.v_permission where action = 'VIEW' order by menu_order, module_name")
                .query(String.class)
                .list();
    }
}
