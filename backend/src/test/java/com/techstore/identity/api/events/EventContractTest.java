package com.techstore.identity.api.events;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Los eventos tienen los campos del contrato, y ninguno para un secreto. Que los valores tampoco lo lleven se prueba con
 * cada caso de uso que maneja contraseñas (FR-037).
 */
class EventContractTest {

    private static final Path CONTRACTS = Path.of("../contracts/events");
    private static final JsonMapper JSON = new JsonMapper();

    @ParameterizedTest
    @CsvSource({
        "profile-changed.json, com.techstore.identity.api.events.ProfileChanged",
        "user-profiles-changed.json, com.techstore.identity.api.events.UserProfilesChanged",
        "user-account-changed.json, com.techstore.identity.api.events.UserAccountChanged",
        "device-changed.json, com.techstore.identity.api.events.DeviceChanged",
    })
    void eventHasExactlyTheFieldsOfItsContract(String file, Class<? extends AccessEvent> type) throws IOException {
        JsonNode contract = JSON.readTree(Files.readString(CONTRACTS.resolve(file)));
        JsonNode example = contract.get("examples").get(0);

        AccessEvent event = JSON.treeToValue(example, type);
        JsonNode sent = JSON.valueToTree(event);

        assertThat(names(sent)).isEqualTo(names(contract.get("properties")));
        assertThat(names(sent.get("actor"))).isEqualTo(names(contract.at("/properties/actor/properties")));
        assertThat(names(JSON.valueToTree(new FieldChange("Correo", null, "a@example.com"))))
                .isEqualTo(names(contract.at("/properties/changes/items/properties")));
        assertThat(JSON.treeToValue(sent, type)).isEqualTo(event);
        assertThat(names(sent))
                .noneMatch(
                        name -> name.matches("(?i).*(password|secret|token|otp|code|pin|key|print|signature|words).*"));
    }

    @ParameterizedTest
    @CsvSource({
        "profile-changed.json, com.techstore.identity.api.events.ProfileChanged$Kind",
        "user-profiles-changed.json, com.techstore.identity.api.events.UserProfilesChanged$Kind",
        "user-account-changed.json, com.techstore.identity.api.events.UserAccountChanged$Kind",
        "device-changed.json, com.techstore.identity.api.events.DeviceChanged$Kind",
    })
    void kindsAreThoseOfTheContract(String file, Class<? extends Enum<?>> kinds) throws IOException {
        JsonNode contract = JSON.readTree(Files.readString(CONTRACTS.resolve(file)));
        Set<String> expected = new TreeSet<>();
        contract.at("/properties/kind/enum").forEach(kind -> expected.add(kind.asString()));

        Set<String> ours = new TreeSet<>();
        for (Enum<?> kind : kinds.getEnumConstants()) {
            ours.add(kind.name());
        }
        assertThat(ours).isEqualTo(expected);
    }

    /** Cada paso dice qué equipo y dónde, y nada con lo que alguien pueda registrarse o hacerse pasar por él. */
    @ParameterizedTest
    @EnumSource(DeviceChanged.Kind.class)
    void CU08_FR_032_noStepOfADeviceHasAFieldForItsCodeItsKeyOrItsWords(DeviceChanged.Kind kind) {
        UUID device = UUID.randomUUID();
        UUID branch = UUID.randomUUID();
        JsonNode sent = JSON.valueToTree(new DeviceChanged(
                UUID.randomUUID(),
                java.time.Instant.now(),
                new Actor(null, "Equipo por registrar", Actor.Channel.APP, "Motorola Moto G84"),
                device,
                "Caja 3, Centro",
                branch,
                kind,
                null,
                List.of()));

        assertThat(names(sent))
                .containsExactly(
                        "actor",
                        "branchId",
                        "changes",
                        "deviceId",
                        "deviceName",
                        "eventId",
                        "kind",
                        "occurredAt",
                        "reason");
        assertThat(sent.get("kind").asString()).isEqualTo(kind.name());
        assertThat(sent.get("deviceId").asString()).isEqualTo(device.toString());
        assertThat(sent.get("branchId").asString()).isEqualTo(branch.toString());
    }

    @Test
    void changesMadeBySystemHaveNoPerson() {
        Actor system = Actor.system();

        assertThat(system.userId()).isNull();
        assertThat(system.name()).isEqualTo("Sistema");
        assertThat(new ProfileChanged(
                                UUID.randomUUID(),
                                java.time.Instant.now(),
                                system,
                                UUID.randomUUID(),
                                "Cajero",
                                ProfileChanged.Kind.CATALOG,
                                null,
                                List.of())
                        .changes())
                .isEmpty();
    }

    private static Set<String> names(JsonNode object) {
        return new TreeSet<>(object.propertyNames());
    }
}
