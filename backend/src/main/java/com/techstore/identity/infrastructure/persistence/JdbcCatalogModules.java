package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.CatalogModules;
import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import com.techstore.identity.domain.access.PermissionCatalog.CatalogModule;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcCatalogModules implements CatalogModules {

    private final JdbcClient db;

    JdbcCatalogModules(JdbcClient db) {
        this.db = db;
    }

    @Override
    public List<CatalogModule> all() {
        Map<String, List<LimitKind>> limits = limits();
        Map<String, CatalogModule> modules = new LinkedHashMap<>();
        Map<String, List<Action>> actions = new LinkedHashMap<>();
        db.sql("""
                        select code, action, label, sensitive, administrator_only, module_code, module_name, menu_group
                        from identity.v_permission
                        order by menu_order, module_name, position
                        """).query((RowCallbackHandler) rs -> {
            String code = rs.getString("module_code");
            modules.putIfAbsent(
                    code,
                    new CatalogModule(
                            code,
                            rs.getString("module_name"),
                            rs.getString("menu_group"),
                            List.of(),
                            limits.getOrDefault(code, List.of())));
            actions.computeIfAbsent(code, key -> new ArrayList<>())
                    .add(new Action(
                            rs.getString("code"),
                            rs.getString("action"),
                            rs.getString("label"),
                            rs.getBoolean("sensitive"),
                            rs.getBoolean("administrator_only")));
        });
        return modules.values().stream()
                .map(module -> new CatalogModule(
                        module.code(), module.name(), module.group(), actions.get(module.code()), module.limits()))
                .toList();
    }

    private Map<String, List<LimitKind>> limits() {
        Map<String, List<LimitKind>> found = new LinkedHashMap<>();
        db.sql("select module_code, limit_type from identity.v_module_limit").query((RowCallbackHandler)
                rs -> found.computeIfAbsent(rs.getString("module_code"), key -> new ArrayList<>())
                        .add(LimitKind.valueOf(rs.getString("limit_type"))));
        found.values().forEach(limits -> limits.sort(null));
        return found;
    }
}
