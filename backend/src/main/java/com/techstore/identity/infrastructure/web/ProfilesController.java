package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.CreateProfileUseCase;
import com.techstore.identity.application.port.in.CreateProfileUseCase.CreateProfileCommand;
import com.techstore.identity.application.port.in.EditProfileUseCase;
import com.techstore.identity.application.port.in.EditProfileUseCase.EditProfileCommand;
import com.techstore.identity.application.port.in.GetPermissionCatalogUseCase;
import com.techstore.identity.application.port.in.ListProfilesUseCase;
import com.techstore.identity.application.port.in.SwitchProfileUseCase;
import com.techstore.identity.application.port.in.ViewProfileUseCase;
import com.techstore.identity.application.port.in.ViewProfileUseCase.ProfileView;
import com.techstore.shared.web.Calls;
import contract.admin.api.ProfilesApi;
import contract.admin.model.DeactivateProfileRequest;
import contract.admin.model.PermissionCatalog;
import contract.admin.model.ProfileContent;
import contract.admin.model.ProfileCreate;
import contract.admin.model.ProfileDetail;
import contract.admin.model.ProfilePreview;
import contract.admin.model.ProfileRow;
import contract.admin.model.ProfileUpdate;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** Operaciones de perfiles y su catálogo (contracts/openapi/admin-api.yaml, tag Profiles). */
@RestController
class ProfilesController {

    private final ListProfilesUseCase listProfiles;
    private final GetPermissionCatalogUseCase getCatalog;
    private final ViewProfileUseCase viewProfile;
    private final CreateProfileUseCase createProfile;
    private final EditProfileUseCase editProfile;
    private final SwitchProfileUseCase switchProfile;

    ProfilesController(
            ListProfilesUseCase listProfiles,
            GetPermissionCatalogUseCase getCatalog,
            ViewProfileUseCase viewProfile,
            CreateProfileUseCase createProfile,
            EditProfileUseCase editProfile,
            SwitchProfileUseCase switchProfile) {
        this.listProfiles = listProfiles;
        this.getCatalog = getCatalog;
        this.viewProfile = viewProfile;
        this.createProfile = createProfile;
        this.editProfile = editProfile;
        this.switchProfile = switchProfile;
    }

    @GetMapping(ProfilesApi.PATH_GET_PERMISSION_CATALOG)
    @Calls(GetPermissionCatalogUseCase.class)
    ResponseEntity<PermissionCatalog> getPermissionCatalog() {
        return ResponseEntity.ok(ProfileMapping.catalog(getCatalog.execute()));
    }

    /** {@code blockedActions} de la lista llega con US7 (T083). */
    @GetMapping(ProfilesApi.PATH_LIST_PROFILES)
    @Calls(ListProfilesUseCase.class)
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

    @PostMapping(ProfilesApi.PATH_CREATE_PROFILE)
    @Calls(CreateProfileUseCase.class)
    ResponseEntity<ProfileDetail> createProfile(@Valid @RequestBody ProfileCreate body) {
        UUID created = createProfile.execute(new CreateProfileCommand(body.getName(), body.getCopyFromId()));
        return detail(HttpStatus.CREATED, created);
    }

    @GetMapping(ProfilesApi.PATH_GET_PROFILE)
    @Calls(ViewProfileUseCase.class)
    ResponseEntity<ProfileDetail> getProfile(@PathVariable("profileId") UUID profileId) {
        return detail(HttpStatus.OK, profileId);
    }

    @PutMapping(ProfilesApi.PATH_UPDATE_PROFILE)
    @Calls(value = EditProfileUseCase.class, method = "save")
    ResponseEntity<ProfileDetail> updateProfile(
            @PathVariable("profileId") UUID profileId,
            @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch,
            @Valid @RequestBody ProfileUpdate body) {
        editProfile.save(new EditProfileCommand(
                profileId,
                Versions.parse(ifMatch),
                body.getName(),
                ProfileMapping.content(body.getPermissions(), body.getLimits()),
                body.getReason()));
        return detail(HttpStatus.OK, profileId);
    }

    @PostMapping(ProfilesApi.PATH_PREVIEW_PROFILE_CHANGE)
    @Calls(value = EditProfileUseCase.class, method = "preview")
    ResponseEntity<ProfilePreview> previewProfileChange(
            @PathVariable("profileId") UUID profileId, @Valid @RequestBody ProfileContent body) {
        return ResponseEntity.ok(ProfileMapping.preview(
                editProfile.preview(profileId, ProfileMapping.content(body.getPermissions(), body.getLimits()))));
    }

    @PostMapping(ProfilesApi.PATH_DEACTIVATE_PROFILE)
    @Calls(value = SwitchProfileUseCase.class, method = "deactivate")
    ResponseEntity<ProfileDetail> deactivateProfile(
            @PathVariable("profileId") UUID profileId,
            @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch,
            @Valid @RequestBody DeactivateProfileRequest body) {
        switchProfile.deactivate(profileId, Versions.parse(ifMatch), body.getReason());
        return detail(HttpStatus.OK, profileId);
    }

    @PostMapping(ProfilesApi.PATH_ACTIVATE_PROFILE)
    @Calls(value = SwitchProfileUseCase.class, method = "activate")
    ResponseEntity<ProfileDetail> activateProfile(
            @PathVariable("profileId") UUID profileId, @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch) {
        switchProfile.activate(profileId, Versions.parse(ifMatch));
        return detail(HttpStatus.OK, profileId);
    }

    /** La ficha como quedó, con su versión para el siguiente cambio. */
    private ResponseEntity<ProfileDetail> detail(HttpStatus status, UUID profileId) {
        ProfileView view = viewProfile.execute(profileId);
        return ResponseEntity.status(status).eTag("\"" + view.version() + "\"").body(ProfileMapping.detail(view));
    }
}
