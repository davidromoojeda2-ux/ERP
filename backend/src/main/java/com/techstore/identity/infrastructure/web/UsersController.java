package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.AssignmentInput;
import com.techstore.identity.application.port.in.CreateUserUseCase;
import com.techstore.identity.application.port.in.CreateUserUseCase.CreateUserCommand;
import com.techstore.identity.application.port.in.CreateUserUseCase.CreatedUser;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.RemoveUserPhoneCommand;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.UpdateUserDataUseCase;
import com.techstore.identity.application.port.in.UpdateUserDataUseCase.UpdateUserDataCommand;
import com.techstore.identity.application.port.in.UserAccountUseCase;
import com.techstore.identity.application.port.in.UserAccountUseCase.DeactivateUserCommand;
import com.techstore.identity.application.port.in.UserAccountUseCase.NewPassword;
import com.techstore.identity.application.port.in.UserProfilesUseCase;
import com.techstore.identity.application.port.in.UserProfilesUseCase.ProfilesPreview;
import com.techstore.identity.application.port.in.UserProfilesUseCase.ReplaceUserProfilesCommand;
import com.techstore.identity.application.port.in.ViewUsersUseCase;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserPage;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserView;
import com.techstore.shared.web.Calls;
import contract.admin.api.UsersApi;
import contract.admin.model.Assignment;
import contract.admin.model.Assignments;
import contract.admin.model.DeactivateProfileRequest;
import contract.admin.model.PhoneRemoval;
import contract.admin.model.UserCreate;
import contract.admin.model.UserDataUpdate;
import contract.admin.model.UserDetail;
import contract.admin.model.UserProfilesUpdate;
import contract.admin.model.UserWithPassword;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Operaciones de usuarios (contracts/openapi/admin-api.yaml, tag Users). */
@RestController
class UsersController {

    private final CreateUserUseCase createUser;
    private final ViewUsersUseCase viewUsers;
    private final UpdateUserDataUseCase updateUserData;
    private final UserProfilesUseCase userProfiles;
    private final RemoveUserPhoneUseCase removeUserPhone;
    private final UserAccountUseCase userAccount;

    UsersController(
            CreateUserUseCase createUser,
            ViewUsersUseCase viewUsers,
            UpdateUserDataUseCase updateUserData,
            UserProfilesUseCase userProfiles,
            RemoveUserPhoneUseCase removeUserPhone,
            UserAccountUseCase userAccount) {
        this.createUser = createUser;
        this.viewUsers = viewUsers;
        this.updateUserData = updateUserData;
        this.userProfiles = userProfiles;
        this.removeUserPhone = removeUserPhone;
        this.userAccount = userAccount;
    }

    @GetMapping(UsersApi.PATH_LIST_USERS)
    @Calls(value = ViewUsersUseCase.class, method = "list")
    ResponseEntity<contract.admin.model.UserPage> listUsers(
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "branchId", required = false) UUID branchId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "12") int size) {
        UserSearchParams.check(q, page, size);
        UserPage found = viewUsers.list(new ViewUsersUseCase.UserSearch(q, branchId, page, size));
        return ResponseEntity.ok(UserMapping.page(found));
    }

    @PostMapping(UsersApi.PATH_CREATE_USER)
    @Calls(CreateUserUseCase.class)
    ResponseEntity<UserWithPassword> createUser(
            @RequestHeader("Idempotency-Key") UUID idempotencyKey, @Valid @RequestBody UserCreate body) {
        CreatedUser created = createUser.execute(new CreateUserCommand(
                idempotencyKey,
                body.getUsername(),
                body.getDisplayName(),
                body.getEmail(),
                input(body.getAssignment())));
        return withPassword(HttpStatus.CREATED, created.user(), created.temporaryPassword(), created.expiresAt());
    }

    @GetMapping(UsersApi.PATH_GET_USER)
    @Calls(value = ViewUsersUseCase.class, method = "get")
    ResponseEntity<UserDetail> getUser(@PathVariable("userId") UUID userId) {
        UserView view = viewUsers.get(userId);
        return ResponseEntity.ok().eTag(etag(view.user())).body(UserMapping.detail(view));
    }

    @PutMapping(UsersApi.PATH_UPDATE_USER_DATA)
    @Calls(UpdateUserDataUseCase.class)
    ResponseEntity<UserDetail> updateUserData(
            @PathVariable("userId") UUID userId,
            @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch,
            @Valid @RequestBody UserDataUpdate body) {
        UserSummary updated = updateUserData.execute(new UpdateUserDataCommand(
                userId, Versions.parse(ifMatch), body.getDisplayName(), body.getEmail(), body.getReason()));
        return detail(updated);
    }

    @PutMapping(UsersApi.PATH_REPLACE_USER_PROFILES)
    @Calls(value = UserProfilesUseCase.class, method = "replace")
    ResponseEntity<UserDetail> replaceUserProfiles(
            @PathVariable("userId") UUID userId,
            @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch,
            @Valid @RequestBody UserProfilesUpdate body) {
        UserSummary updated = userProfiles.replace(new ReplaceUserProfilesCommand(
                userId, Versions.parse(ifMatch), inputs(body.getAssignments()), body.getReason()));
        return detail(updated);
    }

    @PostMapping(UsersApi.PATH_PREVIEW_USER_PROFILES)
    @Calls(value = UserProfilesUseCase.class, method = "preview")
    ResponseEntity<contract.admin.model.UserProfilesPreview> previewUserProfiles(
            @PathVariable("userId") UUID userId, @Valid @RequestBody Assignments body) {
        ProfilesPreview preview = userProfiles.preview(userId, inputs(body.getAssignments()));
        return ResponseEntity.ok(new contract.admin.model.UserProfilesPreview(
                preview.newModules().stream().map(UserMapping::module).toList(), preview.needsCode()));
    }

    @PostMapping(UsersApi.PATH_REMOVE_USER_PHONE)
    @Calls(RemoveUserPhoneUseCase.class)
    ResponseEntity<UserDetail> removeUserPhone(
            @PathVariable("userId") UUID userId, @Valid @RequestBody PhoneRemoval body) {
        UserSummary updated = removeUserPhone.execute(
                new RemoveUserPhoneCommand(userId, Boolean.TRUE.equals(body.getIdentityChecked()), body.getReason()));
        return detail(updated);
    }

    @PostMapping(UsersApi.PATH_GIVE_TEMPORARY_PASSWORD)
    @Calls(value = UserAccountUseCase.class, method = "givePassword")
    ResponseEntity<UserWithPassword> giveTemporaryPassword(@PathVariable("userId") UUID userId) {
        NewPassword given = userAccount.givePassword(userId);
        return withPassword(HttpStatus.OK, given.user(), given.temporaryPassword(), given.expiresAt());
    }

    @PostMapping(UsersApi.PATH_UNLOCK_USER)
    @Calls(value = UserAccountUseCase.class, method = "unlock")
    ResponseEntity<UserDetail> unlockUser(@PathVariable("userId") UUID userId) {
        return detail(userAccount.unlock(userId));
    }

    @PostMapping(UsersApi.PATH_CLOSE_USER_SESSIONS)
    @Calls(value = UserAccountUseCase.class, method = "closeSessions")
    ResponseEntity<UserDetail> closeUserSessions(@PathVariable("userId") UUID userId) {
        return detail(userAccount.closeSessions(userId));
    }

    @PostMapping(UsersApi.PATH_DEACTIVATE_USER)
    @Calls(value = UserAccountUseCase.class, method = "deactivate")
    ResponseEntity<UserDetail> deactivateUser(
            @PathVariable("userId") UUID userId,
            @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch,
            @Valid @RequestBody DeactivateProfileRequest body) {
        return detail(
                userAccount.deactivate(new DeactivateUserCommand(userId, Versions.parse(ifMatch), body.getReason())));
    }

    @PostMapping(UsersApi.PATH_REACTIVATE_USER)
    @Calls(value = UserAccountUseCase.class, method = "reactivate")
    ResponseEntity<UserWithPassword> reactivateUser(
            @PathVariable("userId") UUID userId, @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch) {
        NewPassword given = userAccount.reactivate(userId, Versions.parse(ifMatch));
        return withPassword(HttpStatus.OK, given.user(), given.temporaryPassword(), given.expiresAt());
    }

    /** La contraseña temporal va una sola vez: ni el navegador ni un proxy guardan esta respuesta. */
    private ResponseEntity<UserWithPassword> withPassword(
            HttpStatus status, UserSummary user, String temporaryPassword, Instant expiresAt) {
        UserView view = viewUsers.get(user.id());
        return ResponseEntity.status(status)
                .eTag(etag(view.user()))
                .cacheControl(CacheControl.noStore())
                .body(new UserWithPassword(UserMapping.detail(view), temporaryPassword, UserMapping.time(expiresAt)));
    }

    /** La ficha completa después de un cambio, con lo que quien mira puede hacer ahora. */
    private ResponseEntity<UserDetail> detail(UserSummary updated) {
        UserView view = viewUsers.get(updated.id());
        return ResponseEntity.ok().eTag(etag(view.user())).body(UserMapping.detail(view));
    }

    private static String etag(UserSummary summary) {
        return "\"" + summary.version() + "\"";
    }

    private static List<AssignmentInput> inputs(List<Assignment> assignments) {
        return assignments.stream().map(UsersController::input).toList();
    }

    private static AssignmentInput input(Assignment assignment) {
        return new AssignmentInput(
                assignment.getProfileId(), Boolean.TRUE.equals(assignment.getAllBranches()), assignment.getBranchIds());
    }
}
