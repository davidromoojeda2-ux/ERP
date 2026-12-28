package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.domain.access.AdministratorProfile;
import com.techstore.identity.domain.user.AssignableProfile;
import com.techstore.identity.domain.user.AssignmentPlan.Row;
import com.techstore.identity.domain.user.PersonData;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcUserAccountStore implements UserAccountStore {

    private final JdbcClient db;
    private final UserSummaries summaries;

    JdbcUserAccountStore(JdbcClient db, UserSummaries summaries) {
        this.db = db;
        this.summaries = summaries;
    }

    @Override
    public Optional<CreatedWithKey> findByCreationKey(UUID creationKey) {
        return db.sql("select id, creation_hash from identity.app_user where creation_key = ?")
                .param(creationKey)
                .query((rs, n) -> new CreatedWithKey(rs.getObject("id", UUID.class), rs.getString("creation_hash")))
                .optional();
    }

    @Override
    public boolean usernameExists(String username) {
        return db.sql("select exists (select 1 from identity.app_user where username = ?)")
                .param(username)
                .query(Boolean.class)
                .single();
    }

    @Override
    public Map<UUID, AssignableProfile> assignableProfiles() {
        Map<UUID, AssignableProfile> profiles = new HashMap<>();
        db.sql("select id, name, code, status from identity.profile").query((ResultSet rs) -> {
            UUID id = rs.getObject("id", UUID.class);
            profiles.put(
                    id,
                    new AssignableProfile(
                            id,
                            rs.getString("name"),
                            AdministratorProfile.is(rs.getString("code")),
                            "ACTIVO".equals(rs.getString("status"))));
        });
        return profiles;
    }

    @Override
    public Set<UUID> branchIds() {
        return new HashSet<>(
                db.sql("select id from identity.branch").query(UUID.class).list());
    }

    @Override
    public void insert(NewAccount account) {
        Timestamp now = Timestamp.from(account.now());
        try {
            db.sql("""
                            insert into identity.app_user
                                (id, keycloak_sub, username, display_name, email, search_key, status,
                                 creation_key, creation_hash, updated_by, updated_at, version)
                            values (?, ?, ?, ?, ?, ?, 'ACTIVO', ?, ?, ?, ?, 0)
                            """)
                    .param(account.id())
                    .param(account.keycloakSub())
                    .param(account.username())
                    .param(account.data().displayName())
                    .param(account.data().email())
                    .param(account.searchKey())
                    .param(account.creationKey())
                    .param(account.fingerprint())
                    .param(account.createdBy())
                    .param(now)
                    .update();
        } catch (DuplicateKeyException taken) {
            throw new BusinessException(
                    ErrorKind.CONFLICT,
                    String.valueOf(taken.getMessage()).contains("creation_key")
                            ? "IDEMPOTENCY_KEY_REUSED"
                            : "USERNAME_TAKEN");
        }
        insertRows(account.id(), account.rows(), account.createdBy(), now);
        saveTemporaryPassword(account.id(), account.now(), account.passwordExpiresAt());
    }

    @Override
    public Optional<Account> find(UUID userId) {
        return db.sql("""
                        select u.id, u.keycloak_sub, u.username, u.display_name, u.email, u.status,
                               u.phone_connected_at is not null as phone_connected, u.version, u.updated_at,
                               coalesce(editor.display_name, 'Sistema') as updated_by_name
                        from identity.app_user u
                        left join identity.app_user editor on editor.id = u.updated_by
                        where u.id = ?
                        """).param(userId).query((rs, n) -> account(rs)).optional();
    }

    @Override
    public boolean isActive(UUID userId) {
        return db.sql("select exists (select 1 from identity.app_user where id = ? and status = 'ACTIVO')")
                .param(userId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public Set<Row> rowsOf(UUID userId) {
        return new HashSet<>(db.sql("select profile_id, branch_id from identity.user_profile where user_id = ?")
                .param(userId)
                .query((rs, n) ->
                        new Row(rs.getObject("profile_id", UUID.class), rs.getObject("branch_id", UUID.class)))
                .list());
    }

    @Override
    public void replaceRows(UUID userId, Set<Row> rows, UUID actorId, Instant now) {
        Set<Row> before = rowsOf(userId);
        for (Row gone : before) {
            if (!rows.contains(gone)) {
                db.sql("""
                                delete from identity.user_profile
                                where user_id = ? and profile_id = ? and branch_id is not distinct from ?
                                """)
                        .param(userId)
                        .param(gone.profileId())
                        .param(gone.branchId())
                        .update();
            }
        }
        Set<Row> added = new HashSet<>(rows);
        added.removeAll(before);
        insertRows(userId, added, actorId, Timestamp.from(now));
        touch(userId, actorId, now);
    }

    @Override
    public void updateData(UUID userId, PersonData data, String searchKey, UUID actorId, Instant now) {
        db.sql("update identity.app_user set display_name = ?, email = ?, search_key = ? where id = ?")
                .param(data.displayName())
                .param(data.email())
                .param(searchKey)
                .param(userId)
                .update();
        touch(userId, actorId, now);
    }

    @Override
    public ProfilesAccess accessOf(Set<UUID> profileIds) {
        String[] ids = strings(profileIds);
        List<MenuModule> modules = db.sql("""
                        select distinct opened.module_code as code, opened.module_name as name, opened.menu_group,
                            opened.menu_order
                        from identity.profile p
                        join identity.profile_permission pp on pp.profile_id = p.id
                        join identity.v_menu_opening opened on opened.permission_code = pp.permission_code
                        where p.id = any(cast(? as uuid[])) and p.status = 'ACTIVO'
                        order by opened.menu_order, opened.module_name
                        """)
                .param(ids)
                .query((rs, n) ->
                        new MenuModule(rs.getString("code"), rs.getString("name"), rs.getString("menu_group")))
                .list();
        boolean sensitive = db.sql("""
                        select exists (
                            select 1 from identity.profile p
                            join identity.profile_permission pp on pp.profile_id = p.id
                            join identity.v_permission perm on perm.code = pp.permission_code and perm.sensitive
                            where p.id = any(cast(? as uuid[])) and p.status = 'ACTIVO')
                        """).param(ids).query(Boolean.class).single();
        return new ProfilesAccess(modules, sensitive);
    }

    @Override
    public boolean hasSensitiveAccess(UUID userId) {
        return db.sql("select exists (select 1 from identity.v_sensitive_person where user_id = ?)")
                .param(userId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public void deactivate(UUID userId, UUID actorId, Instant now) {
        db.sql("delete from identity.profile_delegation where user_id = ?")
                .param(userId)
                .update();
        db.sql("""
                        update identity.app_user
                        set status = 'INACTIVO', delegation_notice = false, sessions_valid_from = ?
                        where id = ?
                        """).param(Timestamp.from(now)).param(userId).update();
        touch(userId, actorId, now);
    }

    @Override
    public void reactivate(UUID userId, UUID actorId, Instant now) {
        db.sql("update identity.app_user set status = 'ACTIVO', sessions_valid_from = ? where id = ?")
                .param(Timestamp.from(now))
                .param(userId)
                .update();
        touch(userId, actorId, now);
    }

    @Override
    public Map<UUID, String> names(Set<UUID> ids) {
        Map<UUID, String> names = new HashMap<>();
        db.sql("""
                        select id, name from identity.profile where id = any(cast(? as uuid[]))
                        union all
                        select id, name from identity.branch where id = any(cast(? as uuid[]))
                        """).param(strings(ids)).param(strings(ids)).query((RowCallbackHandler)
                rs -> names.put(rs.getObject("id", UUID.class), rs.getString("name")));
        return names;
    }

    @Override
    public UserSummary summary(UUID userId) {
        return summaries.of(userId);
    }

    @Override
    public SearchResult search(SearchQuery query) {
        return new UserSearch(db, summaries).run(query);
    }

    @Override
    public boolean isVisible(UUID userId, Visibility visibility) {
        if (visibility.allUsers()) {
            return true;
        }
        return db.sql("""
                        select exists (select 1 from identity.user_profile
                                       where user_id = ? and branch_id = any(cast(? as uuid[])))
                        """)
                .param(userId)
                .param(strings(visibility.branches()))
                .query(Boolean.class)
                .single();
    }

    @Override
    public List<Expired> expiredTemporaryPasswords(Instant now) {
        return db.sql("""
                        select t.user_id, u.keycloak_sub, t.expires_at
                        from identity.temporary_password t
                        join identity.app_user u on u.id = t.user_id
                        where t.expires_at <= ?
                        """)
                .param(Timestamp.from(now))
                .query((rs, n) -> new Expired(
                        rs.getObject("user_id", UUID.class),
                        rs.getObject("keycloak_sub", UUID.class),
                        rs.getTimestamp("expires_at").toInstant()))
                .list();
    }

    @Override
    public void forgetTemporaryPassword(UUID userId, Instant dueAt) {
        db.sql("delete from identity.temporary_password where user_id = ? and expires_at = ?")
                .param(userId)
                .param(Timestamp.from(dueAt))
                .update();
    }

    @Override
    public void saveTemporaryPassword(UUID userId, Instant issuedAt, Instant expiresAt) {
        db.sql("""
                        insert into identity.temporary_password (user_id, issued_at, expires_at) values (?, ?, ?)
                        on conflict (user_id) do update set issued_at = excluded.issued_at, expires_at = excluded.expires_at
                        """)
                .param(userId)
                .param(Timestamp.from(issuedAt))
                .param(Timestamp.from(expiresAt))
                .update();
    }

    @Override
    public boolean anyActiveAdministrator() {
        return db.sql("""
                        select exists (
                            select 1 from identity.user_profile up
                            join identity.profile p on p.id = up.profile_id and p.code = :admin
                            join identity.app_user u on u.id = up.user_id and u.status = 'ACTIVO')
                        """)
                .param("admin", AdministratorProfile.CODE)
                .query(Boolean.class)
                .single();
    }

    @Override
    public boolean anotherActiveAdministrator(UUID userId) {
        return db.sql("""
                        select exists (
                            select 1 from identity.user_profile up
                            join identity.profile p on p.id = up.profile_id and p.code = :admin
                            join identity.app_user u on u.id = up.user_id and u.status = 'ACTIVO'
                            where up.user_id <> :person)
                        """)
                .param("admin", AdministratorProfile.CODE)
                .param("person", userId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public Optional<Account> findActiveAdministrator(String username) {
        return db.sql("""
                        select u.id, u.keycloak_sub, u.username, u.display_name, u.email, u.status,
                               u.phone_connected_at is not null as phone_connected, u.version, u.updated_at,
                               'Sistema' as updated_by_name
                        from identity.app_user u
                        where u.username = :username and u.status = 'ACTIVO'
                          and exists (select 1 from identity.user_profile up
                                      join identity.profile p on p.id = up.profile_id and p.code = :admin
                                      where up.user_id = u.id)
                        """)
                .param("username", username)
                .param("admin", AdministratorProfile.CODE)
                .query((rs, n) -> account(rs))
                .optional();
    }

    private void insertRows(UUID userId, Set<Row> rows, UUID actorId, Timestamp now) {
        for (Row row : rows) {
            db.sql("""
                            insert into identity.user_profile (id, user_id, profile_id, branch_id, assigned_by, assigned_at)
                            values (uuidv7(), ?, ?, ?, ?, ?)
                            """)
                    .param(userId)
                    .param(row.profileId())
                    .param(row.branchId())
                    .param(actorId)
                    .param(now)
                    .update();
        }
    }

    private void touch(UUID userId, UUID actorId, Instant now) {
        db.sql("update identity.app_user set updated_by = ?, updated_at = ?, version = version + 1 where id = ?")
                .param(actorId)
                .param(Timestamp.from(now))
                .param(userId)
                .update();
    }

    private static Account account(ResultSet rs) throws SQLException {
        return new Account(
                rs.getObject("id", UUID.class),
                rs.getObject("keycloak_sub", UUID.class),
                rs.getString("username"),
                new PersonData(rs.getString("display_name"), rs.getString("email")),
                "ACTIVO".equals(rs.getString("status")),
                rs.getBoolean("phone_connected"),
                rs.getLong("version"),
                rs.getString("updated_by_name"),
                UserSummaries.instant(rs.getTimestamp("updated_at")));
    }

    static String[] strings(Collection<UUID> ids) {
        return ids.stream().map(UUID::toString).toArray(String[]::new);
    }
}
