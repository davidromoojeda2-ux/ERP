package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import contract.admin.api.MeApi;
import contract.admin.model.BranchRef;
import contract.admin.model.MyProfile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** Mis datos para la web. */
@RestController
class MeController implements MeApi {

    private final GetMyProfileUseCase useCase;

    MeController(GetMyProfileUseCase useCase) {
        this.useCase = useCase;
    }

    @Override
    public ResponseEntity<MyProfile> getMyProfile() {
        var profile = useCase.execute();
        var branches = profile.branches().stream()
                .map(branch -> new BranchRef(branch.id(), branch.name()))
                .toList();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new MyProfile(profile.userId(), profile.displayName(), branches));
    }
}
