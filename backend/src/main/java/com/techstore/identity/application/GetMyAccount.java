package com.techstore.identity.application;

import com.techstore.identity.application.port.in.GetMyAccountUseCase;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedBranch;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedProfile;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.CurrentAccess;
import com.techstore.identity.application.port.out.CurrentAccess.UserAccess;
import com.techstore.identity.application.port.out.PhoneRequirements;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.domain.Branch;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class GetMyAccount implements GetMyAccountUseCase {

    private final CurrentAccess current;
    private final UserAccountStore store;
    private final PhoneRequirements requirements;

    GetMyAccount(CurrentAccess current, UserAccountStore store, PhoneRequirements requirements) {
        this.current = current;
        this.store = store;
        this.requirements = requirements;
    }

    @Override
    @Transactional(readOnly = true)
    public OwnAccount execute() {
        UserAccess me = current.current();
        UUID id = me.user().id();
        Set<UUID> open = me.access().branches().stream().map(Branch::id).collect(Collectors.toSet());
        UserSummary summary = store.summary(id);
        return new OwnAccount(
                summary.displayName(),
                summary.username(),
                summary.profiles().stream()
                        .filter(AssignedProfile::active)
                        .map(profile -> own(profile, open))
                        .toList(),
                summary.phoneConnected(),
                requirements
                        .ofUser(id)
                        .filter(PhoneRequirements.Target::requiresCode)
                        .isPresent());
    }

    private static OwnProfile own(AssignedProfile profile, Set<UUID> open) {
        return new OwnProfile(
                profile.name(),
                profile.allBranches(),
                profile.branches().stream()
                        .filter(branch -> open.contains(branch.id()))
                        .map(AssignedBranch::name)
                        .toList());
    }
}
