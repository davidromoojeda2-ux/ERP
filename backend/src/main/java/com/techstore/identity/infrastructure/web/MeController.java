package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import com.techstore.shared.web.Calls;
import contract.admin.api.MeApi;
import contract.admin.model.BranchRef;
import contract.admin.model.MyProfile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Mis datos para la web. */
@RestController
class MeController {

    private final GetMyProfileUseCase useCase;

    MeController(GetMyProfileUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping(MeApi.PATH_GET_MY_PROFILE)
    @Calls(GetMyProfileUseCase.class)
    ResponseEntity<MyProfile> getMyProfile() {
        var profile = useCase.execute();
        var branches = profile.branches().stream()
                .map(branch -> new BranchRef(branch.id(), branch.name()))
                .toList();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new MyProfile(profile.userId(), profile.displayName(), branches));
    }
}
