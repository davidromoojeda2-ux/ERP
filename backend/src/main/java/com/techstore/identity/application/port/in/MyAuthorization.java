package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.access.Grants;
import java.util.List;

/**
 * Módulos, acciones y límites de quien pregunta.
 *
 * @param branches las de sus perfiles activos, por nombre; vacío si no tiene ninguno (FR-005)
 */
public record MyAuthorization(boolean administrator, List<MenuModule> modules, List<BranchAccess> branches) {

    public MyAuthorization {
        modules = List.copyOf(modules);
        branches = List.copyOf(branches);
    }

    /** @param group título que lo agrupa en el menú, o {@code null} */
    public record MenuModule(String code, String name, String group) {}

    public record BranchAccess(Branch branch, Grants grants) {}
}
