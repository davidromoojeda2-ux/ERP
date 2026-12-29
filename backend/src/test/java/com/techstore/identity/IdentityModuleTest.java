package com.techstore.identity;

import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.api.ContractedPackages;
import com.techstore.identity.api.OpenSessions;
import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.modulith.test.ApplicationModuleTest;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;

/** El módulo arranca solo y exige sus permisos sin depender de {@code channels}. */
@ApplicationModuleTest
@Import(ContainersTestConfig.class)
class IdentityModuleTest {

    /** Lo implementa {@code licensing}, que aquí no arranca; la base es la misma de las demás pruebas. */
    @TestConfiguration
    static class EverythingContracted {

        @Bean
        ContractedPackages contractedPackages() {
            return code -> true;
        }

        /** Lo implementa {@code channels}, que tampoco arranca. */
        @Bean
        OpenSessions openSessions() {
            return keycloakSub -> List.of();
        }
    }

    @Autowired
    GetMyProfileUseCase getMyProfile;

    @Test
    void permissionIsCheckedInTheUseCase() {
        assertThatExceptionOfType(AuthenticationCredentialsNotFoundException.class)
                .isThrownBy(getMyProfile::execute);
    }
}
