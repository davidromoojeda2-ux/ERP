package com.techstore.licensing;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Los paquetes los cambia solo el proveedor: ninguna operación los expone (RF-LIC-02). */
class NoPackageOperationTest {

    @ParameterizedTest
    @ValueSource(strings = {"admin-api.yaml", "mobile-api.yaml"})
    void RFLIC01_E10_noOperationTouchesThePackages(String contract) throws IOException {
        assertThat(Files.readAllLines(Path.of("../contracts/openapi", contract)))
                .anyMatch(line -> line.matches("  /.*"))
                .as("ni una ruta, ni un campo, ni un operationId")
                .noneMatch(
                        line -> line.matches("(?i)\\s*(operationId: )?\\S*(package|paquete|licen[sc])\\S*" + "(:.*)?"));
    }
}
