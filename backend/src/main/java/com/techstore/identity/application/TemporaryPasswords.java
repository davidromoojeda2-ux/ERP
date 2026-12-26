package com.techstore.identity.application;

import com.techstore.identity.domain.user.PasswordWords;
import com.techstore.identity.domain.user.TemporaryPassword;
import java.security.SecureRandom;
import java.time.Instant;
import org.springframework.stereotype.Service;

/** Genera contraseñas temporales con {@link SecureRandom} (research R13). */
@Service
class TemporaryPasswords {

    private final PasswordWords words = PasswordWords.load();
    private final SecureRandom random = new SecureRandom();

    TemporaryPassword next(String username) {
        return TemporaryPassword.generate(words, random, username, Instant.now());
    }
}
