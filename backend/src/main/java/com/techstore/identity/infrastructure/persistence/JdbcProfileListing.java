package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.ListProfilesUseCase.ProfileRow;
import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.out.ProfileListing;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcProfileListing implements ProfileListing {

    private final JdbcClient db;

    JdbcProfileListing(JdbcClient db) {
        this.db = db;
    }

    @Override
    public List<ProfileRow> all() {
        Map<UUID, List<MenuModule>> modules = new LinkedHashMap<>();
        db.sql("""
                        select distinct pp.profile_id, m.module_code as code, m.module_name as name, m.menu_group,
                            m.menu_order
                        from identity.profile_permission pp
                        join identity.v_menu_opening m on m.permission_code = pp.permission_code
                        order by m.menu_order, m.module_name
                        """).query((RowCallbackHandler)
                rs -> modules.computeIfAbsent(rs.getObject("profile_id", UUID.class), id -> new ArrayList<>())
                        .add(new MenuModule(rs.getString("code"), rs.getString("name"), rs.getString("menu_group"))));
        return db.sql("""
                        select p.id, p.name, p.code is not null as initial, p.status = 'ACTIVO' as active,
                               (select count(distinct up.user_id) from identity.user_profile up
                                where up.profile_id = p.id) as user_count
                        from identity.profile p
                        order by p.status = 'ACTIVO' desc, p.name_key
                        """)
                .query((rs, n) -> {
                    UUID id = rs.getObject("id", UUID.class);
                    return new ProfileRow(
                            id,
                            rs.getString("name"),
                            rs.getBoolean("initial"),
                            rs.getBoolean("active"),
                            modules.getOrDefault(id, List.of()),
                            rs.getInt("user_count"));
                })
                .list();
    }
}
