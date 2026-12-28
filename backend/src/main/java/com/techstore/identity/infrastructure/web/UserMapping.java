package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.MyAuthorization;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserPage;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserRow;
import com.techstore.identity.application.port.in.ViewUsersUseCase.UserView;
import contract.admin.model.AssignedProfile;
import contract.admin.model.MenuModule;
import contract.admin.model.NamedRef;
import contract.admin.model.UserDetail;
import contract.admin.model.UserDetailLock;
import contract.admin.model.UserDetailSessionsInner;
import contract.admin.model.UserStatus;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

/** De los casos de uso al contrato. */
final class UserMapping {

    private UserMapping() {}

    static UserDetail detail(UserView view) {
        UserSummary summary = view.user();
        UserDetail detail = new UserDetail(
                        summary.id(),
                        summary.displayName(),
                        profiles(summary.profiles()),
                        summary.modules().stream().map(UserMapping::module).toList(),
                        view.allowedActions().stream()
                                .map(action -> UserDetail.AllowedActionsEnum.fromValue(action.name()))
                                .toList())
                .delegation(null);
        // Sin user:view solo van nombre, perfiles, sucursales y módulos (FR-034)
        if (summary.username() == null) {
            return detail.sessions(null);
        }
        return detail.username(summary.username())
                .email(summary.email())
                .status(UserStatus.fromValue(summary.status()))
                .lock(
                        view.lock() == null
                                ? null
                                : new UserDetailLock(
                                        time(view.lock().since()),
                                        time(view.lock().until())))
                .phoneConnected(summary.phoneConnected())
                .lastLoginAt(time(summary.lastLoginAt()))
                .sessions(view.sessions().stream()
                        .map(session -> new UserDetailSessionsInner(
                                UserDetailSessionsInner.ChannelEnum.fromValue(
                                        session.channel().name()),
                                session.client(),
                                time(session.startedAt())))
                        .toList());
    }

    static contract.admin.model.UserPage page(UserPage page) {
        return new contract.admin.model.UserPage(
                page.items().stream().map(UserMapping::row).toList(), page.page(), page.size(), page.total());
    }

    private static contract.admin.model.UserRow row(UserRow row) {
        contract.admin.model.UserRow result =
                new contract.admin.model.UserRow(row.id(), row.displayName(), profiles(row.profiles()));
        if (row.username() == null) {
            return result;
        }
        return result.username(row.username())
                .status(UserStatus.fromValue(row.status()))
                .lastLoginAt(time(row.lastLoginAt()));
    }

    private static List<AssignedProfile> profiles(
            List<com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedProfile> profiles) {
        return profiles.stream()
                .map(p -> new AssignedProfile(
                        p.profileId(),
                        p.name(),
                        p.active(),
                        p.allBranches(),
                        p.branches().stream()
                                .map(b -> new NamedRef(b.id(), b.name()))
                                .toList()))
                .toList();
    }

    static MenuModule module(MyAuthorization.MenuModule module) {
        return new MenuModule(module.code(), module.name()).group(module.group());
    }

    static OffsetDateTime time(Instant instant) {
        return instant == null ? null : OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}
