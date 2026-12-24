package com.techstore.identity.api;

/** Qué contrató esta instalación. La implementa {@code licensing}; sin ella el servidor no arranca (RF-LIC-02). */
@FunctionalInterface
public interface ContractedPackages {

    boolean includes(PackageCode code);
}
