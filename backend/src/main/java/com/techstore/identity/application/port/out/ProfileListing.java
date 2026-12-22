package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.in.ListProfilesUseCase.ProfileRow;
import java.util.List;

/** Los perfiles con sus módulos y cuántas personas los usan. */
public interface ProfileListing {

    /** Activos primero y luego por nombre. */
    List<ProfileRow> all();
}
