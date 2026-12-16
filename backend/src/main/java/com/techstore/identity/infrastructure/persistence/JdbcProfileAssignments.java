package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.ProfileAssignments;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.identity.domain.access.GrantedPermission;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.access.ProfileAssignment;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcProfileAssignments implements ProfileAssignments {

    private final JdbcClient db;
    private final BranchRepository branches;

    JdbcProfileAssignments(JdbcClient db, BranchRepository branches) {
        this.db = db;
        this.branches = branches;
    }

    @Override
    public List<ProfileAssignment> of(UUID userId) {
        return db.sql("""
                        select profile.code, profile.status, assigned.branch_id,
                            array(
                                select permission.code from identity.profile_permission
                                join identity.permission on permission.code = permission_code
                                where profile_id = profile.id and retired_at is null and not sensitive
                            ) as normal,
                            array(
                                select permission.code from identity.profile_permission
                                join identity.permission on permission.code = permission_code
                                where profile_id = profile.id and retired_at is null and sensitive
                            ) as sensitive,
                            coalesce(limits.discount, 0) as discount,
                            coalesce(limits.void, 0) as void,
                            coalesce(limits.return, 0) as return,
                            coalesce(limits.approval, 0) as approval
                        from identity.user_profile as assigned
                        join identity.profile on profile.id = assigned.profile_id
                        cross join lateral (
                            select max(value) filter (where limit_type = 'DISCOUNT_PCT') as discount,
                                max(value) filter (where limit_type = 'VOID_AMOUNT') as void,
                                max(value) filter (where limit_type = 'RETURN_AMOUNT') as return,
                                max(value) filter (where limit_type = 'PO_APPROVAL_AMOUNT') as approval
                            from identity.profile_limit where profile_id = profile.id
                        ) as limits
                        where assigned.user_id = ?
                        """).param(userId).query((rs, row) -> assignment(rs)).list();
    }

    @Override
    public List<Branch> branches() {
        return branches.findAll().stream().map(BranchEntity::toDomain).toList();
    }

    private static ProfileAssignment assignment(ResultSet rs) throws SQLException {
        Set<GrantedPermission> permissions = Stream.concat(
                        permissions(rs, "normal", false), permissions(rs, "sensitive", true))
                .collect(Collectors.toSet());
        return new ProfileAssignment(
                rs.getString("code"),
                Status.valueOf(rs.getString("status")),
                rs.getObject("branch_id", UUID.class),
                permissions,
                new Limits(rs.getInt("discount"), rs.getInt("void"), rs.getInt("return"), rs.getInt("approval")));
    }

    private static Stream<GrantedPermission> permissions(ResultSet rs, String column, boolean sensitive)
            throws SQLException {
        return Arrays.stream((String[]) rs.getArray(column).getArray())
                .map(code -> new GrantedPermission(code, sensitive));
    }
}
