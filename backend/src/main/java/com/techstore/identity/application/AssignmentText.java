package com.techstore.identity.application;

import com.techstore.identity.domain.user.AssignmentPlan.Row;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Los perfiles de una persona como los lee el historial: «Cajero» → «San Isidro, Centro». */
final class AssignmentText {

    static final String ALL_BRANCHES = "Todas las sucursales";

    private AssignmentText() {}

    /** Ids de perfiles y sucursales que hay que nombrar. */
    static Set<UUID> ids(Set<Row> rows) {
        return rows.stream()
                .flatMap(row -> Stream.of(row.profileId(), row.branchId()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    /** Por nombre de perfil, sus sucursales en orden alfabético. */
    static Map<String, String> byProfile(Set<Row> rows, Map<UUID, String> names) {
        Map<String, Set<String>> branches = new TreeMap<>();
        for (Row row : rows) {
            String branch = row.branchId() == null ? ALL_BRANCHES : names.get(row.branchId());
            branches.computeIfAbsent(names.get(row.profileId()), name -> new TreeSet<>())
                    .add(branch);
        }
        Map<String, String> text = new TreeMap<>();
        branches.forEach((profile, list) -> text.put(profile, String.join(", ", list)));
        return text;
    }
}
