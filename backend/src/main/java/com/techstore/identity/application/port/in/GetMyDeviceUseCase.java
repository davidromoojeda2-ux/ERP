package com.techstore.identity.application.port.in;

import org.springframework.security.access.prepost.PreAuthorize;

/** El equipo pregunta cómo va su registro (CU-08-E3 a E5). */
public interface GetMyDeviceUseCase {

    @PreAuthorize("hasPermission(null, 'device:enroll')")
    MyDevice execute();
}
