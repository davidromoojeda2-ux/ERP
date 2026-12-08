package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import contract.mobile.api.MeApi;
import contract.mobile.model.BranchRef;
import contract.mobile.model.MyProfile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** Mis datos para la app. */
@RestController
class MobileMeController implements MeApi {

    private final GetMyProfileUseCase useCase;

    MobileMeController(GetMyProfileUseCase useCase) {
        this.useCase = useCase;
    }

    @Override
    public ResponseEntity<MyProfile> getMyMobileProfile() {
        var profile = useCase.execute();
        var branches = profile.branches().stream()
                .map(branch -> new BranchRef(branch.id(), branch.name()))
                .toList();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new MyProfile(profile.userId(), profile.displayName(), branches));
    }
}
