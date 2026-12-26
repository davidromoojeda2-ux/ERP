package com.techstore.identity.domain.profile;

import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

/** Qué cambia en un perfil (FR-011), en el orden del catálogo. */
public record ProfileDiff(List<Action> gained, List<Action> lost, List<LimitChange> limits) {

    public ProfileDiff {
        gained = List.copyOf(gained);
        lost = List.copyOf(lost);
        limits = List.copyOf(limits);
    }

    public record LimitChange(LimitKind limit, int before, int after) {}

    public static ProfileDiff between(ProfileContent before, ProfileContent after, PermissionCatalog catalog) {
        return new ProfileDiff(
                catalog.actionsIn(without(after.permissions(), before.permissions())),
                catalog.actionsIn(without(before.permissions(), after.permissions())),
                Stream.of(LimitKind.values())
                        .map(limit -> new LimitChange(limit, limit.of(before.limits()), limit.of(after.limits())))
                        .filter(change -> change.before() != change.after())
                        .toList());
    }

    public boolean isEmpty() {
        return gained.isEmpty() && lost.isEmpty() && limits.isEmpty();
    }

    private static Set<String> without(Set<String> all, Set<String> some) {
        Set<String> rest = new HashSet<>(all);
        rest.removeAll(some);
        return rest;
    }
}
