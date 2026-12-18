package com.techstore.identity.domain.access;

import java.util.HashSet;
import java.util.Set;

/** Lo que se puede hacer en una sucursal. */
public record Grants(Set<String> permissions, Limits limits) {

    public Grants {
        permissions = Set.copyOf(permissions);
    }

    /** Con varios perfiles, las acciones se suman (RN-23). */
    Grants plus(Grants other) {
        Set<String> all = new HashSet<>(permissions);
        all.addAll(other.permissions);
        return new Grants(all, limits.highest(other.limits));
    }
}
