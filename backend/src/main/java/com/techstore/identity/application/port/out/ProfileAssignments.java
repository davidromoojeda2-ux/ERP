package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.access.ProfileAssignment;
import java.util.List;
import java.util.UUID;

/** Perfiles dados a cada persona. */
public interface ProfileAssignments {

    /** También los de perfiles inactivos; sin los permisos retirados del catálogo. */
    List<ProfileAssignment> of(UUID userId);

    /** Todas las sucursales, también las cerradas. */
    List<Branch> branches();
}
