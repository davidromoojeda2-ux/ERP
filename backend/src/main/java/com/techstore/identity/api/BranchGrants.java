package com.techstore.identity.api;

import java.util.Map;
import java.util.Set;

/** Lo que una persona puede hacer en una sucursal, con sus perfiles ya sumados (RN-23). */
public record BranchGrants(Set<String> permissions, Map<LimitType, Integer> limits) {

    public BranchGrants {
        permissions = Set.copyOf(permissions);
        limits = Map.copyOf(limits);
    }

    /** 0 es «No puede». */
    public int limit(LimitType type) {
        return limits.getOrDefault(type, 0);
    }
}
