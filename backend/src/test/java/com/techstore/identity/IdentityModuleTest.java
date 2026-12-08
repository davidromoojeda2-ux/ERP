package com.techstore.identity;

import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.modulith.test.ApplicationModuleTest;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;

/** El módulo arranca solo y exige sus permisos sin depender de {@code channels}. */
@ApplicationModuleTest
@Import(ContainersTestConfig.class)
class IdentityModuleTest {

    @Autowired
    GetMyProfileUseCase getMyProfile;

    @Test
    void permissionIsCheckedInTheUseCase() {
        assertThatExceptionOfType(AuthenticationCredentialsNotFoundException.class)
                .isThrownBy(getMyProfile::execute);
    }
}
