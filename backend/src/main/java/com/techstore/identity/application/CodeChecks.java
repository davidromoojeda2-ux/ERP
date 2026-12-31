package com.techstore.identity.application;

import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.CodeCheckCount;
import com.techstore.identity.application.port.out.PhoneCodes;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Comprueba el código del celular de quien ya entró (specs/009, R21). El tope cuenta también los buenos: cada uno
 * reinicia el conteo de Keycloak, y sin tope serviría para seguir probando contraseñas.
 */
@Service
class CodeChecks {

    private static final int MAX = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final CodeCheckCount count;
    private final PhoneCodes codes;
    private final AccountProvider accounts;

    CodeChecks(CodeCheckCount count, PhoneCodes codes, AccountProvider accounts) {
        this.count = count;
        this.codes = codes;
        this.accounts = accounts;
    }

    /** @param code {@code null} si no lo escribió */
    void require(Account person, String code) {
        if (code == null) {
            throw wrong("REQUIRED", "Escribe el código de tu celular.");
        }
        // Con la cuenta bloqueada, Keycloak responde lo mismo que con un código malo
        requireNotLocked(person);
        Instant now = Instant.now();
        count.add(person.id(), MAX, now, now.minus(WINDOW)).ifPresent(started -> {
            throw BusinessException.tooMany("CODE_CHECK_WAIT", Duration.between(now, started.plus(WINDOW)));
        });
        if (!codes.isValid(person.username(), code)) {
            requireNotLocked(person);
            throw wrong("PHONE_CODE_INVALID", "Ese código no es correcto.");
        }
    }

    private void requireNotLocked(Account person) {
        AccountProvider.Lock lock = accounts.stateOf(person.keycloakSub())
                .orElseThrow(() -> new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .lock();
        if (lock != null) {
            Duration wait = Duration.between(Instant.now(), lock.until());
            throw BusinessException.tooMany("ACCOUNT_LOCKED", wait.isPositive() ? wait : Duration.ofSeconds(1));
        }
    }

    private static BusinessException wrong(String code, String message) {
        return BusinessException.invalid(List.of(new FieldError("code", code, message)));
    }
}
