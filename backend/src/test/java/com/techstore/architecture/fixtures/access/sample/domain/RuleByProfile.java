package com.techstore.architecture.fixtures.access.sample.domain;

import com.techstore.identity.api.InitialProfile;

public class RuleByProfile {
    boolean allowed(String code) {
        return InitialProfile.ADMIN.name().equals(code);
    }
}
