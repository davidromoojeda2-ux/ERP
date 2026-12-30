package com.techstore.identity.application.port.out;

import com.techstore.identity.api.AppDevice;
import java.util.Optional;

/** El equipo que firmó esta solicitud. */
public interface CurrentDevice {

    Optional<AppDevice> get();
}
