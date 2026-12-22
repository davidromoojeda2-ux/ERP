package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.PhoneRequirements;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcPhoneRequirements implements PhoneRequirements {

    private final JdbcClient db;

    JdbcPhoneRequirements(JdbcClient db) {
        this.db = db;
    }

    @Override
    public Optional<Target> ofUser(UUID userId) {
        return db.sql("""
                        select u.keycloak_sub,
                            exists(select 1 from identity.v_user_access v where v.user_id = u.id and v.sensitive) as requires_code
                        from identity.app_user u
                        where u.id = ? and u.status = 'ACTIVO'
                        """)
                .param(userId)
                .query((rs, row) ->
                        new Target(rs.getObject("keycloak_sub", UUID.class), rs.getBoolean("requires_code")))
                .optional();
    }

    @Override
    public List<Target> ofProfile(UUID profileId) {
        return db.sql("""
                        select distinct u.keycloak_sub,
                            exists(select 1 from identity.v_user_access v where v.user_id = u.id and v.sensitive) as requires_code
                        from identity.app_user u
                        join identity.user_profile up on up.user_id = u.id
                        where up.profile_id = ? and u.status = 'ACTIVO'
                        """)
                .param(profileId)
                .query((rs, row) ->
                        new Target(rs.getObject("keycloak_sub", UUID.class), rs.getBoolean("requires_code")))
                .list();
    }

    @Override
    public List<Target> ofAllActiveUsers() {
        return db.sql("""
                        select u.keycloak_sub,
                            exists(select 1 from identity.v_user_access v where v.user_id = u.id and v.sensitive) as requires_code
                        from identity.app_user u
                        where u.status = 'ACTIVO'
                        """)
                .query((rs, row) ->
                        new Target(rs.getObject("keycloak_sub", UUID.class), rs.getBoolean("requires_code")))
                .list();
    }
}
