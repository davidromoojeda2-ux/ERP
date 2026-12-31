package com.techstore.identity.application.port.in;

import com.techstore.identity.api.IdentityPermissions;
import java.net.URI;
import org.springframework.security.access.prepost.PreAuthorize;

/** Encender el código o cambiar de celular, con un permiso de 10 minutos (specs/009, FR-021, CU-08-E38 y E40). */
public interface StartMyPhoneConnectionUseCase {

    /** @param code del celular conectado; {@code null} si no tiene ninguno */
    @PreAuthorize("hasPermission(null, '" + IdentityPermissions.SELF_EDIT + "')")
    URI execute(String code);
}
