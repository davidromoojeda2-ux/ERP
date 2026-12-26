package com.techstore.licensing.infrastructure.config;

import com.techstore.identity.api.ContractedPackages;
import com.techstore.identity.api.PackageCode;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Paquetes de la configuración de la instalación, separados por comas. El Básico va siempre (research R4). */
@Component
final class ConfiguredPackages implements ContractedPackages {

    private final Set<PackageCode> contracted = EnumSet.of(PackageCode.BASIC);

    ConfiguredPackages(@Value("${techstore.packages}") String packages) {
        Arrays.stream(packages.split(","))
                .map(String::strip)
                .filter(code -> !code.isEmpty())
                .map(ConfiguredPackages::parse)
                .forEach(contracted::add);
    }

    @Override
    public boolean includes(PackageCode code) {
        return contracted.contains(code);
    }

    private static PackageCode parse(String code) {
        return Arrays.stream(PackageCode.values())
                .filter(known -> known.name().equals(code))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("TECHSTORE_PACKAGES tiene un paquete que no existe: "
                        + code + ". Los válidos son " + Arrays.toString(PackageCode.values())));
    }
}
