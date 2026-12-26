package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.ProfileStore;
import com.techstore.identity.domain.access.AdministratorProfile;
import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.profile.Profile;
import com.techstore.identity.domain.profile.ProfileContent;
import com.techstore.identity.domain.profile.ProfileDiff;
import com.techstore.identity.domain.profile.ProfileName;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcProfileStore implements ProfileStore {

    private static final String HOLDERS = """
            select u.id, u.display_name as name, u.status = 'ACTIVO' as active,
                   u.phone_connected_at is not null as phone_connected
            from identity.app_user u
            where exists (select 1 from identity.user_profile held
                          where held.user_id = u.id and held.profile_id = :profile""";

    private final JdbcClient db;

    JdbcProfileStore(JdbcClient db) {
        this.db = db;
    }

    @Override
    public Optional<StoredProfile> find(UUID profileId) {
        return db.sql("""
                        select p.code, p.name, p.status = 'ACTIVO' as active, p.version, p.updated_at,
                               p.version > 0 or p.updated_by is not null as changed,
                               coalesce(editor.display_name, 'Sistema') as updated_by_name
                        from identity.profile p
                        left join identity.app_user editor on editor.id = p.updated_by
                        where p.id = ?
                        """)
                .param(profileId)
                .query(Row.class)
                .optional()
                .map(row -> new StoredProfile(
                        new Profile(
                                profileId,
                                AdministratorProfile.is(row.code()),
                                new ProfileName(row.name()),
                                row.active(),
                                content(profileId)),
                        row.code() != null,
                        row.version(),
                        row.changed(),
                        row.updatedByName(),
                        row.updatedAt().toInstant()));
    }

    private record Row(
            String code,
            String name,
            boolean active,
            long version,
            Timestamp updatedAt,
            boolean changed,
            String updatedByName) {}

    private ProfileContent content(UUID profileId) {
        Set<String> permissions =
                db.sql("""
                        select held.permission_code
                        from identity.profile_permission held
                        join identity.v_permission p on p.code = held.permission_code
                        where held.profile_id = ?
                        """).param(profileId).query(String.class).set();
        Map<LimitKind, Integer> limits = new EnumMap<>(LimitKind.class);
        db.sql("""
                        select limit_type, value from identity.v_profile_limit where profile_id = ?
                        """).param(profileId).query((RowCallbackHandler)
                rs -> limits.put(LimitKind.valueOf(rs.getString("limit_type")), rs.getInt("value")));
        return new ProfileContent(permissions, Limits.of(limit -> limits.getOrDefault(limit, 0)));
    }

    @Override
    public boolean nameTaken(ProfileName name, UUID exceptProfileId) {
        return db.sql("select exists (select 1 from identity.profile where name_key = ? and id <> ?)")
                .param(name.key())
                .param(exceptProfileId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public void insert(Profile profile, UUID actorId, Instant now) {
        db.sql("""
                        insert into identity.profile
                            (id, name, name_key, status, created_by, created_at, updated_by, updated_at, version)
                        values (:id, :name, :key, 'ACTIVO', :actor, :now, :actor, :now, 0)
                        """)
                .param("id", profile.id())
                .param("name", profile.name().value())
                .param("key", profile.name().key())
                .param("actor", actorId)
                .param("now", Timestamp.from(now))
                .update();
        profile.content().permissions().forEach(permission -> grant(profile.id(), permission));
        for (LimitKind limit : LimitKind.values()) {
            int value = limit.of(profile.content().limits());
            if (value > 0) {
                saveLimit(profile.id(), limit, value);
            }
        }
    }

    @Override
    public void update(Profile profile, ProfileDiff diff, UUID actorId, Instant now) {
        diff.gained().forEach(action -> grant(profile.id(), action.code()));
        diff.lost()
                .forEach(action -> db.sql(
                                "delete from identity.profile_permission where profile_id = ? and permission_code = ?")
                        .param(profile.id())
                        .param(action.code())
                        .update());
        diff.limits().forEach(change -> saveLimit(profile.id(), change.limit(), change.after()));
        touch(profile, actorId, now);
    }

    @Override
    public void updateStatus(Profile profile, UUID actorId, Instant now) {
        touch(profile, actorId, now);
    }

    @Override
    public List<Holder> holders(UUID profileId) {
        return db.sql(HOLDERS + ") order by u.search_key")
                .param("profile", profileId)
                .query(Holder.class)
                .list();
    }

    @Override
    public List<Holder> holdersIn(UUID profileId, Set<UUID> branches) {
        return db.sql(HOLDERS + " and held.branch_id = any(cast(:branches as uuid[]))) order by u.search_key")
                .param("profile", profileId)
                .param("branches", JdbcUserAccountStore.strings(branches))
                .query(Holder.class)
                .list();
    }

    private void touch(Profile profile, UUID actorId, Instant now) {
        db.sql("""
                        update identity.profile set name = :name, name_key = :key, status = :status,
                            updated_by = :actor, updated_at = :now, version = version + 1
                        where id = :id
                        """)
                .param("name", profile.name().value())
                .param("key", profile.name().key())
                .param("status", profile.active() ? "ACTIVO" : "INACTIVO")
                .param("actor", actorId)
                .param("now", Timestamp.from(now))
                .param("id", profile.id())
                .update();
    }

    private void grant(UUID profileId, String permission) {
        db.sql("insert into identity.profile_permission (profile_id, permission_code) values (?, ?)")
                .param(profileId)
                .param(permission)
                .update();
    }

    private void saveLimit(UUID profileId, LimitKind limit, int value) {
        db.sql("""
                        insert into identity.profile_limit (profile_id, limit_type, value) values (?, ?, ?)
                        on conflict (profile_id, limit_type) do update set value = excluded.value
                        """).param(profileId).param(limit.name()).param(value).update();
    }
}
