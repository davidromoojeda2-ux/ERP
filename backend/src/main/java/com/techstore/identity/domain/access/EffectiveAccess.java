package com.techstore.identity.domain.access;

import com.techstore.identity.domain.Branch;
import java.text.Collator;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Lo que una persona puede hacer en cada sucursal abierta donde tiene un perfil activo. Lo que no está aquí está
 * prohibido (RN-23, FR-001).
 *
 * @param administrator si tiene ese perfil: no da ningún permiso por sí solo
 * @param grants por sucursal, en orden alfabético del español
 */
public record EffectiveAccess(boolean administrator, Map<Branch, Grants> grants) {

    public EffectiveAccess {
        grants = Collections.unmodifiableMap(new LinkedHashMap<>(grants));
    }

    /**
     * @param branches todas las de la tienda, también las cerradas
     * @param strongLogin si entró con el código del celular
     */
    public static EffectiveAccess of(List<ProfileAssignment> assignments, List<Branch> branches, boolean strongLogin) {
        Collator spanish = Collator.getInstance(Locale.of("es", "PE"));
        Map<Branch, Grants> grants = new LinkedHashMap<>();
        branches.stream()
                .filter(Branch::isActive)
                .sorted(Comparator.comparing(Branch::name, spanish::compare))
                .forEach(branch -> assignments.stream()
                        .filter(assignment -> assignment.appliesTo(branch))
                        .map(assignment -> assignment.grants(strongLogin))
                        .reduce(Grants::plus)
                        .ifPresent(sum -> grants.put(branch, sum)));
        return new EffectiveAccess(assignments.stream().anyMatch(ProfileAssignment::isAdministrator), grants);
    }

    public List<Branch> branches() {
        return List.copyOf(grants.keySet());
    }
}
