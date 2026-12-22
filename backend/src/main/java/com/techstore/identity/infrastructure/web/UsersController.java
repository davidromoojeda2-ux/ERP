package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.RemoveUserPhoneCommand;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import contract.admin.api.UsersApi;
import contract.admin.model.AssignedProfile;
import contract.admin.model.MenuModule;
import contract.admin.model.NamedRef;
import contract.admin.model.PhoneRemoval;
import contract.admin.model.UserDetail;
import contract.admin.model.UserStatus;
import jakarta.validation.Valid;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Operaciones de usuarios. En US5 expone {@code removeUserPhone}; el resto llega en US3 y US6. */
@RestController
class UsersController {

    private final RemoveUserPhoneUseCase removeUserPhone;

    UsersController(RemoveUserPhoneUseCase removeUserPhone) {
        this.removeUserPhone = removeUserPhone;
    }

    @PostMapping(UsersApi.PATH_REMOVE_USER_PHONE)
    ResponseEntity<UserDetail> removeUserPhone(
            @PathVariable("userId") UUID userId, @Valid @RequestBody PhoneRemoval body) {
        UserSummary updated = removeUserPhone.execute(
                new RemoveUserPhoneCommand(userId, Boolean.TRUE.equals(body.getIdentityChecked()), body.getReason()));
        return ResponseEntity.ok().eTag("\"" + updated.version() + "\"").body(toDetail(updated));
    }

    private static UserDetail toDetail(UserSummary summary) {
        List<AssignedProfile> profiles = summary.profiles().stream()
                .map(p -> new AssignedProfile(
                        p.profileId(),
                        p.name(),
                        p.active(),
                        p.allBranches(),
                        p.branches().stream()
                                .map(b -> new NamedRef(b.id(), b.name()))
                                .toList()))
                .toList();
        List<MenuModule> modules = summary.modules().stream()
                .map(m -> new MenuModule(m.code(), m.name()).group(m.group()))
                .toList();
        OffsetDateTime lastLogin =
                summary.lastLoginAt() == null ? null : OffsetDateTime.ofInstant(summary.lastLoginAt(), ZoneOffset.UTC);
        return new UserDetail(summary.id(), summary.displayName(), profiles, modules, List.of())
                .username(summary.username())
                .email(summary.email())
                .status(UserStatus.fromValue(summary.status()))
                .phoneConnected(summary.phoneConnected())
                .lastLoginAt(lastLogin)
                .sessions(List.of());
    }
}
