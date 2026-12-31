package com.techstore;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import com.techstore.shared.config.ServerSecret;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class ProfilesTest {

    private static ApplicationContextRunner profile(String name) {
        return new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withPropertyValues("spring.profiles.active=" + name);
    }

    @ParameterizedTest
    @CsvSource({"local, true, true", "staging, true, false", "prod, false, false"})
    void sampleDataIsOnlyLoadedWhereItBelongs(String name, boolean people, boolean administrators) {
        profile(name).run(context -> {
            List<String> locations = Binder.get(context.getEnvironment())
                    .bind("spring.flyway.locations", Bindable.listOf(String.class))
                    .get();
            assertThat(locations).contains("classpath:db/migration");
            assertThat(locations.contains("classpath:db/seed/h1")).isEqualTo(people);
            assertThat(locations.contains("classpath:db/seed/local")).isEqualTo(administrators);
        });
    }

    @ParameterizedTest
    @ValueSource(strings = {"local", "staging", "prod"})
    void serverKeysHaveNoDefaultValue(String name) {
        profile(name).run(context -> {
            for (String key : List.of(
                    "techstore.audit.key", "techstore.keycloak-admin.secret",
                    "techstore.keycloak-admin.code-check-secret", "techstore.device-code.key")) {
                assertThatIllegalArgumentException()
                        .as(key)
                        .isThrownBy(() -> context.getEnvironment().getRequiredProperty(key));
            }
        });
        profile(name)
                .withPropertyValues(
                        "TECHSTORE_AUDIT_KEY=una",
                        "TECHSTORE_KEYCLOAK_ADMIN_SECRET=otra",
                        "TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET=cuarta",
                        "TECHSTORE_DEVICE_CODE_KEY=tercera")
                .run(context -> {
                    assertThat(context.getEnvironment().getProperty("techstore.audit.key"))
                            .isEqualTo("una");
                    assertThat(context.getEnvironment().getProperty("techstore.keycloak-admin.secret"))
                            .isEqualTo("otra");
                    assertThat(context.getEnvironment().getProperty("techstore.keycloak-admin.code-check-secret"))
                            .isEqualTo("cuarta");
                    assertThat(context.getEnvironment().getProperty("techstore.device-code.key"))
                            .isEqualTo("tercera");
                });
    }

    /** Como los enlaza Spring Boot: una variable que falta llega como su propio nombre entre llaves. */
    @ParameterizedTest
    @ValueSource(strings = {"local", "staging", "prod"})
    void aMissingServerKeyIsNotTakenAsAKey(String name) {
        profile(name).run(context -> {
            for (String key : List.of(
                    "techstore.audit.key",
                    "techstore.keycloak-admin.secret",
                    "techstore.keycloak-admin.code-check-secret",
                    "techstore.device-code.key",
                    "techstore.web.client-secret")) {
                String bound = Binder.get(context.getEnvironment())
                        .bind(key, Bindable.of(String.class))
                        .get();
                assertThatIllegalStateException()
                        .as(key)
                        .isThrownBy(() -> ServerSecret.requirePresent(key, bound))
                        .withMessage("Falta " + key);
            }
        });
    }

    @ParameterizedTest
    @ValueSource(strings = {"staging", "prod"})
    void databaseAccessComesFromTheEnvironment(String name) {
        profile(name)
                .withPropertyValues(
                        "TECHSTORE_DB_URL=jdbc:postgresql://servidor/techstore", "TECHSTORE_DB_PASSWORD=del-entorno")
                .run(context -> {
                    assertThat(context.getEnvironment().getProperty("spring.datasource.url"))
                            .isEqualTo("jdbc:postgresql://servidor/techstore");
                    assertThat(context.getEnvironment().getProperty("spring.datasource.password"))
                            .isEqualTo("del-entorno");
                });
    }
}
