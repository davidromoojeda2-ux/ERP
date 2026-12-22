package com.techstore.identity.domain.user;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.IntFunction;

/**
 * Los perfiles de una persona, sucursal por sucursal, ya revisados (FR-017, FR-018, FR-013).
 *
 * <p>Un perfil inactivo no se asigna, pero la asignación que ya tenía se conserva.
 */
public final class AssignmentPlan {

    private final Set<Row> rows;

    private AssignmentPlan(Set<Row> rows) {
        this.rows = Set.copyOf(rows);
    }

    /**
     * Los perfiles de {@code replaceUserProfiles}; los errores apuntan a {@code assignments[i]}.
     *
     * @param profiles los que existen, por id
     * @param branches las sucursales que existen
     * @param current lo que la persona ya tiene
     */
    public static AssignmentPlan of(
            List<Assignment> requested, Map<UUID, AssignableProfile> profiles, Set<UUID> branches, Set<Row> current) {
        return build(requested, profiles, branches, current, index -> "assignments[" + index + "]");
    }

    /** El perfil con el que se crea una cuenta; los errores apuntan a {@code assignment}. */
    public static AssignmentPlan single(
            Assignment requested, Map<UUID, AssignableProfile> profiles, Set<UUID> branches) {
        return build(List.of(requested), profiles, branches, Set.of(), index -> "assignment");
    }

    private static AssignmentPlan build(
            List<Assignment> requested,
            Map<UUID, AssignableProfile> profiles,
            Set<UUID> branches,
            Set<Row> current,
            IntFunction<String> field) {
        List<FieldError> errors = new ArrayList<>();
        Set<UUID> seen = new HashSet<>();
        Set<Row> rows = new LinkedHashSet<>();
        for (int index = 0; index < requested.size(); index++) {
            Assignment assignment = requested.get(index);
            String prefix = field.apply(index);
            AssignableProfile profile = profiles.get(assignment.profileId());
            if (profile == null || !seen.add(profile.id())) {
                errors.add(new FieldError(prefix + ".profileId", "INVALID", "Elige un perfil distinto en cada fila."));
            } else {
                errors.addAll(check(assignment, profile, branches, prefix));
                rows.addAll(rowsOf(assignment, profile));
            }
        }
        if (!errors.isEmpty()) {
            throw BusinessException.invalid(errors);
        }
        requireActiveForNewRows(rows, profiles, current);
        return new AssignmentPlan(rows);
    }

    private static List<FieldError> check(
            Assignment assignment, AssignableProfile profile, Set<UUID> branches, String prefix) {
        if (profile.administrator()) {
            return assignment.allBranches() && assignment.branchIds().isEmpty()
                    ? List.of()
                    : List.of(new FieldError(
                            prefix + ".allBranches", "ALL_BRANCHES_REQUIRED", "El Administrador vale en todas."));
        }
        if (assignment.allBranches()) {
            return List.of(new FieldError(
                    prefix + ".allBranches", "ONLY_ADMINISTRATOR", "Solo el Administrador vale en todas."));
        }
        if (assignment.branchIds().isEmpty() || !branches.containsAll(assignment.branchIds())) {
            return List.of(new FieldError(prefix + ".branchIds", "REQUIRED", "Enciende al menos una sucursal."));
        }
        return List.of();
    }

    private static List<Row> rowsOf(Assignment assignment, AssignableProfile profile) {
        if (profile.administrator()) {
            return List.of(new Row(profile.id(), null));
        }
        return assignment.branchIds().stream()
                .map(branch -> new Row(profile.id(), branch))
                .toList();
    }

    private static void requireActiveForNewRows(
            Set<Row> rows, Map<UUID, AssignableProfile> profiles, Set<Row> current) {
        boolean inactiveAdded = rows.stream()
                .filter(row -> !current.contains(row))
                .anyMatch(row -> !profiles.get(row.profileId()).active());
        if (inactiveAdded) {
            throw new BusinessException(ErrorKind.CONFLICT, "PROFILE_INACTIVE");
        }
    }

    public Set<Row> rows() {
        return rows;
    }

    /**
     * Una fila de {@code identity.user_profile}.
     *
     * @param branchId {@code null} solo con el Administrador
     */
    public record Row(UUID profileId, UUID branchId) {}
}
