package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.techstore.identity.api.LoginFacts;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.application.port.out.UserLogins.LoginState;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Qué ingreso cuenta como hecho con el celular (research R10, SC-007). */
class RegisterLoginServiceTest {

    private static final UUID SUB = UUID.randomUUID();
    private static final UUID USER = UUID.randomUUID();
    private static final Instant LOGIN = Instant.parse("2027-02-01T15:00:00Z");

    private final UserLogins users = mock(UserLogins.class);
    private final AccountProvider accounts = mock(AccountProvider.class);
    private final RegisterLoginService service = new RegisterLoginService(users, accounts);

    @Test
    void R10_connectingThePhoneCountsAsACodeOnlyWithinThirtyMinutes() {
        stored(null, null);
        connected(LOGIN.minusSeconds(60));
        assertThat(web(false)).isTrue();

        connected(LOGIN.minusSeconds(31 * 60));
        assertThat(web(false)).isFalse();
        // Conectado después de entrar: ese ingreso no tuvo código
        connected(LOGIN.plusSeconds(60));
        assertThat(web(false)).isFalse();
    }

    @Test
    void CU19_E36_aNewPhoneReplacesTheStoredDateOfTheOldOne() {
        stored(LOGIN.minusSeconds(86_400), LOGIN.minusSeconds(3_600));
        Instant newPhone = LOGIN.minusSeconds(30);
        connected(newPhone);

        assertThat(web(false)).isTrue();
        verify(users).recordLogin(USER, LOGIN, newPhone);
    }

    @Test
    void SC_007_whenKeycloakDoesNotAnswerTheLoginHasNoCode() {
        // La fecha guardada es reciente, pero nadie confirmó que ese celular siga conectado
        stored(LOGIN.minusSeconds(60), null);
        when(accounts.phoneConnectedAt(SUB))
                .thenThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"));

        assertThat(web(false)).isFalse();
        assertThat(web(true)).isTrue();
    }

    @Test
    void R10_theAppAsksKeycloakOnceAndThenComparesTheStoredDate() {
        stored(LOGIN.minusSeconds(60), LOGIN);

        assertThat(service.register(new LoginFacts(SUB, LOGIN, false, false))).isTrue();
        verify(accounts, never()).phoneConnectedAt(any());
        verify(users, never()).recordLogin(any(), any(), any());
    }

    @Test
    void SC_007_aTokenWithoutLoginTimeNeverCountsAsTheFirstConnection() {
        stored(Instant.now().minusSeconds(60), null);

        assertThat(service.register(new LoginFacts(SUB, null, false, false))).isFalse();
        verify(users, never()).recordLogin(any(), any(), any());
    }

    @Test
    void anAccountThatIsNotInTheErpIsNeverStrong() {
        when(users.findByKeycloakSub(SUB)).thenReturn(Optional.empty());

        assertThat(web(true)).isFalse();
    }

    private boolean web(boolean otp) {
        return service.register(new LoginFacts(SUB, LOGIN, otp, true));
    }

    private void stored(Instant phone, Instant lastLogin) {
        when(users.findByKeycloakSub(SUB)).thenReturn(Optional.of(new LoginState(USER, phone, lastLogin, null)));
    }

    private void connected(Instant at) {
        when(accounts.phoneConnectedAt(SUB)).thenReturn(Optional.of(at));
    }
}
