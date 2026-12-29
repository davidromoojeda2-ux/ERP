package com.techstore.architecture.fixtures.access.sample.infrastructure.config;

import com.techstore.identity.api.InitialProfile;

/** No declara ningún módulo: pregunta por el perfil. */
class RuleInConfig {

    boolean isBoss(String code) {
        return InitialProfile.valueOf(code) == InitialProfile.ADMIN;
    }
}
