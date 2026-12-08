package com.techstore.identity.domain;

import java.util.UUID;

public record Branch(UUID id, String name, Status status) {

    public boolean isActive() {
        return status == Status.ACTIVO;
    }
}
