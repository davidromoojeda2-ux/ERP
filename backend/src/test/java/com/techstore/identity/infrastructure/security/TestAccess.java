package com.techstore.identity.infrastructure.security;

import com.techstore.identity.application.port.out.ProfileAssignments;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.access.ProfileAssignment;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

/** Los mismos perfiles para cualquiera; cuenta cuántas veces se leyeron. */
record TestAccess(List<ProfileAssignment> profiles, List<Branch> branches, AtomicInteger reads)
        implements ProfileAssignments {

    TestAccess(List<ProfileAssignment> profiles, List<Branch> branches) {
        this(profiles, branches, new AtomicInteger());
    }

    @Override
    public List<ProfileAssignment> of(UUID userId) {
        reads.incrementAndGet();
        return profiles;
    }
}
