package com.techstore;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Un comando del equipo técnico arranca sin abrir puertos (research R18). */
class TechstoreApplicationTest {

    @Test
    void R18_onlyAnAdminCommandStartsWithoutPorts() {
        assertThat(TechstoreApplication.isAdminCommand("--techstore.admin=crear"))
                .isTrue();
        assertThat(TechstoreApplication.isAdminCommand("--server.port=8080")).isFalse();
        assertThat(TechstoreApplication.withoutPorts("--techstore.admin=recuperar", "--server.port=8080"))
                .containsExactly("--techstore.admin=recuperar", "--server.port=-1", "--management.server.port=-1");
    }
}
