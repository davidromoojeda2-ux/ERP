package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedProfile;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserRow;
import com.techstore.identity.application.port.out.UserAccountStore.SearchQuery;
import com.techstore.identity.application.port.out.UserAccountStore.SearchResult;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Lista de personas: primero las bloqueadas, luego las que deben conectar su celular, el resto por nombre y al final
 * las de baja (FR-019, CU-19-E26). Con 300 filas no lleva índice de texto (research R16).
 */
final class UserSearch {

    /** Sin {@code user:view} solo se busca por nombre: tampoco ve el usuario (FR-034). */
    private static final String NAME_ONLY_KEY = "lower(translate(u.display_name, 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun'))";

    private final JdbcClient db;
    private final UserSummaries summaries;

    UserSearch(JdbcClient db, UserSummaries summaries) {
        this.db = db;
        this.summaries = summaries;
    }

    SearchResult run(SearchQuery query) {
        String key = query.visibility().withAccountData() ? "u.search_key" : NAME_ONLY_KEY;
        String pattern = query.text() == null ? null : "%" + escape(query.text()) + "%";
        List<Found> found = db.sql("""
                        select u.id, u.display_name, u.username, u.status, u.last_login_at,
                               case when u.status = 'INACTIVO' then 3
                                    when u.keycloak_sub = any(cast(:locked as uuid[])) then 0
                                    when {phonePending} then 1
                                    else 2 end as rank,
                               count(*) over () as total
                        from identity.app_user u
                        where (:all or exists (
                                  select 1 from identity.user_profile up
                                  where up.user_id = u.id and up.branch_id = any(cast(:visible as uuid[]))))
                          and (cast(:pattern as text) is null
                               or {searchKey} like :pattern escape '\\'
                               or exists (
                                  select 1 from identity.user_profile up
                                  join identity.profile p on p.id = up.profile_id
                                  where up.user_id = u.id and p.name_key like :pattern escape '\\'))
                          and (cast(:branch as uuid) is null or exists (
                                  select 1 from identity.user_profile up
                                  where up.user_id = u.id
                                    and (up.branch_id = cast(:branch as uuid) or up.branch_id is null)))
                        order by rank, u.search_key, u.id
                        limit :size offset :offset
                        """.replace("{phonePending}", UserSummaries.PHONE_PENDING)
                        .replace("{searchKey}", key))
                .param("locked", JdbcUserAccountStore.strings(query.lockedSubs()))
                .param("all", query.visibility().allUsers())
                .param(
                        "visible",
                        JdbcUserAccountStore.strings(query.visibility().branches()))
                .param("pattern", pattern)
                .param("branch", query.branchId())
                .param("size", query.size())
                .param("offset", (long) query.page() * query.size())
                .query((rs, n) -> new Found(
                        rs.getObject("id", UUID.class),
                        rs.getString("display_name"),
                        rs.getString("username"),
                        rank(rs.getInt("rank")),
                        UserSummaries.instant(rs.getTimestamp("last_login_at")),
                        rs.getInt("total")))
                .list();
        if (found.isEmpty()) {
            return new SearchResult(List.of(), total(query));
        }
        Map<UUID, List<AssignedProfile>> profiles =
                summaries.profiles(found.stream().map(Found::id).toList());
        boolean full = query.visibility().withAccountData();
        List<UserRow> rows = new ArrayList<>();
        for (Found row : found) {
            rows.add(new UserRow(
                    row.id(),
                    row.displayName(),
                    full ? row.username() : null,
                    full ? row.status() : null,
                    full ? row.lastLoginAt() : null,
                    profiles.getOrDefault(row.id(), List.of())));
        }
        return new SearchResult(rows, found.getFirst().total());
    }

    /** Una página más allá del final: el total sale de contar sin paginar. */
    private int total(SearchQuery query) {
        if (query.page() == 0) {
            return 0;
        }
        return run(new SearchQuery(query.text(), query.branchId(), query.visibility(), query.lockedSubs(), 0, 1))
                .total();
    }

    private static String rank(int rank) {
        return switch (rank) {
            case 0 -> "LOCKED";
            case 1 -> "PHONE_PENDING";
            case 3 -> "INACTIVE";
            default -> "ACTIVE";
        };
    }

    private static String escape(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private record Found(UUID id, String displayName, String username, String status, Instant lastLoginAt, int total) {}
}
