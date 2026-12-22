package com.techstore.identity.application;

import com.techstore.identity.application.port.in.ListProfilesUseCase;
import com.techstore.identity.application.port.out.ProfileListing;
import java.util.List;
import org.springframework.stereotype.Service;

/** Lista de perfiles para elegir uno al crear o asignar (CU-19-E18). {@code blockedActions} llega con US7 (T083). */
@Service
class ListProfiles implements ListProfilesUseCase {

    private final ProfileListing profiles;

    ListProfiles(ProfileListing profiles) {
        this.profiles = profiles;
    }

    @Override
    public List<ProfileRow> execute() {
        return profiles.all();
    }
}
