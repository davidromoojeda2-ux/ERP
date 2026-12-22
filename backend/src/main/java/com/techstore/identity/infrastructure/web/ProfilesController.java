package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.ListProfilesUseCase;
import contract.admin.api.ProfilesApi;
import contract.admin.model.ProfileRow;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Operaciones de perfiles. En US3, la lista para asignar; el resto llega con US2 (T058). */
@RestController
class ProfilesController {

    private final ListProfilesUseCase listProfiles;

    ProfilesController(ListProfilesUseCase listProfiles) {
        this.listProfiles = listProfiles;
    }

    @GetMapping(ProfilesApi.PATH_LIST_PROFILES)
    ResponseEntity<List<ProfileRow>> listProfiles() {
        return ResponseEntity.ok(listProfiles.execute().stream()
                .map(row -> new ProfileRow(
                        row.id(),
                        row.name(),
                        row.initial(),
                        row.active(),
                        row.modules().stream().map(UserMapping::module).toList(),
                        row.userCount(),
                        List.of()))
                .toList());
    }
}
