package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.techstore.identity.api.LoginFacts;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.application.port.out.UserLogins.LoginState;
import com.techstore.identity.domain.account.PhoneChange;
import com.techstore.identity.domain.account.SessionCutoff;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

/** Qué ingreso cuenta como hecho con el celular (research R10, SC-007). */
class RegisterLoginServiceTest {

    private static final UUID SUB = UUID.randomUUID();
    private static final UUID USER = UUID.randomUUID();
    private static final String SID = "ana-1";
    private static final Instant LOGIN = Instant.parse("2027-02-01T15:00:00Z");

    private final UserLogins users = mock(UserLogins.class);
    private final AccountProvider accounts = mock(AccountProvider.class);
    private final SettleAccountChanges settle = mock(SettleAccountChanges.class);
    private final AccountChanges changes = mock(AccountChanges.class);
    private final RegisterLoginService service = new RegisterLoginService(users, accounts, settle, changes);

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

    /** Lo conectó otra sesión hace un momento: este ingreso solo probó la contraseña. */
    @Test
    void R10_aPhoneConnectedInAnotherSessionDoesNotCountAsACode() {
        stored(LOGIN.minusSeconds(60), null);
        connected(LOGIN.minusSeconds(60));
        when(changes.connectedPhone(USER, SID)).thenReturn(false);

        assertThat(web(false)).isFalse();
        assertThat(app(false)).isFalse();
        assertThat(web(true)).isTrue();
    }

    /** Apagó el código y su sesión de la app sigue: no se pregunta a Keycloak en cada solicitud. */
    @Test
    void CU08_R23_afterTurningTheCodeOffTheAppDoesNotAskKeycloakEveryTime() {
        stored(null, LOGIN);

        assertThat(app(true)).isFalse();

        verify(accounts, never()).phonesConnectedAt(any());
    }

    /** Otro ya decidió el cambio y le falta borrar el anterior: aquí no se elige cuál queda. */
    @Test
    void CU08_R22_aLoginWhileTheChangeIsBeingFinishedRemovesNothing() {
        stored(LOGIN.minusSeconds(86_400), LOGIN.minusSeconds(3_600));
        when(accounts.phonesConnectedAt(SUB)).thenReturn(List.of(LOGIN.minusSeconds(600), LOGIN.minusSeconds(10)));
        when(changes.pending(SUB))
                .thenReturn(
                        List.of(new AccountChanges.Pending(UUID.randomUUID(), SUB, List.of(UUID.randomUUID()), false)));

        assertThat(web(true)).isFalse();

        verify(accounts, never()).removeExtraPhones(any());
        verify(users, never()).closeSessions(any(), any());
    }

    @Test
    void SC_007_whenKeycloakDoesNotAnswerTheLoginHasNoCode() {
        // La fecha guardada es reciente, pero nadie confirmó que ese celular siga conectado
        stored(LOGIN.minusSeconds(60), null);
        when(accounts.phonesConnectedAt(SUB))
                .thenThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"));

        assertThat(web(false)).isFalse();
        assertThat(web(true)).isFalse();
        assertThat(app(false)).isFalse();
        // Si quedara registrado, la siguiente solicitud de la app usaría la fecha vieja sin preguntar
        verify(users, never()).recordLogin(any(), any(), any());
    }

    @Test
    void SC_007_aPhoneAlreadyRemovedInKeycloakIsForgotten() {
        stored(LOGIN.minusSeconds(60), null);
        when(accounts.phonesConnectedAt(SUB)).thenReturn(List.of());

        assertThat(app(false)).isFalse();
        verify(users).recordLogin(USER, LOGIN, null);
    }

    @Test
    void CU19_E36_aCodeWrittenJustBeforeThePhoneWasRemovedDoesNotCount() {
        // El ingreso terminó después del retiro; el token conserva el código del celular viejo
        stored(null, null);
        when(accounts.phonesConnectedAt(SUB)).thenReturn(List.of());
        assertThat(web(true)).isFalse();
        assertThat(app(true)).isFalse();

        stored(null, LOGIN);
        assertThat(app(true)).isFalse();
    }

    @Test
    void R10_aCodeCountsWithAPhoneConnectedLongAgo() {
        stored(null, null);
        connected(LOGIN.minusSeconds(86_400));

        assertThat(web(true)).isTrue();
        assertThat(web(false)).isFalse();
    }

    @Test
    void SC_007_aSecondPhoneIsRemovedAndEveryoneLogsInAgain() {
        stored(LOGIN.minusSeconds(86_400), LOGIN.minusSeconds(3_600));
        when(accounts.phonesConnectedAt(SUB)).thenReturn(List.of(LOGIN.minusSeconds(600), LOGIN.minusSeconds(10)));

        assertThat(web(false)).isFalse();

        InOrder order = inOrder(users, accounts);
        order.verify(users).closeSessions(eq(USER), any());
        order.verify(accounts).closeSessions(SUB);
        order.verify(accounts).removeExtraPhones(SUB);
        verify(users, never()).recordLogin(any(), any(), any());
        assertThat(web(true)).isFalse();
    }

    @Test
    void CU08_R22_aLoginInTheMiddleOfAPhoneChangeRemovesNothing() {
        stored(LOGIN.minusSeconds(86_400), LOGIN.minusSeconds(3_600));
        when(accounts.phonesConnectedAt(SUB)).thenReturn(List.of(LOGIN.minusSeconds(600), LOGIN.minusSeconds(10)));
        when(changes.permit(USER)).thenReturn(Optional.of(PhoneChange.grant("ana-otra", Instant.now())));

        assertThat(web(true)).isFalse();

        verify(settle).settle(SUB);
        verify(accounts, never()).removeExtraPhones(any());
        verify(users, never()).closeSessions(any(), any());
        verify(users, never()).recordLogin(any(), any(), any());
    }

    @Test
    void CU08_R19_aChangeNobodyAppliedYetIsAppliedBeforeCountingPhones() {
        stored(LOGIN.minusSeconds(86_400), LOGIN.minusSeconds(3_600));
        Instant newPhone = LOGIN.minusSeconds(30);
        when(accounts.phonesConnectedAt(SUB))
                .thenReturn(List.of(LOGIN.minusSeconds(86_400), newPhone))
                .thenReturn(List.of(newPhone));

        assertThat(web(true)).isTrue();

        verify(accounts, never()).removeExtraPhones(any());
        verify(users).recordLogin(USER, LOGIN, newPhone);
    }

    @Test
    void R10_theAppAsksKeycloakOnceAndThenComparesTheStoredDate() {
        stored(LOGIN.minusSeconds(60), LOGIN);

        assertThat(app(false)).isTrue();
        verify(accounts, never()).phonesConnectedAt(any());
        verify(users, never()).recordLogin(any(), any(), any());
    }

    @Test
    void SC_007_aTokenWithoutLoginTimeIsNeverStrong() {
        stored(Instant.now().minusSeconds(60), null);

        assertThat(service.register(new LoginFacts(SUB, null, false, false, SID)))
                .isFalse();
        assertThat(service.register(new LoginFacts(SUB, null, true, false, SID)))
                .isFalse();
        verify(users, never()).recordLogin(any(), any(), any());
    }

    @Test
    void anAccountThatIsNotInTheErpIsNeverStrong() {
        when(users.findByKeycloakSub(SUB)).thenReturn(Optional.empty());

        assertThat(web(true)).isFalse();
    }

    private boolean app(boolean otp) {
        return service.register(new LoginFacts(SUB, LOGIN, otp, false, SID));
    }

    private boolean web(boolean otp) {
        return service.register(new LoginFacts(SUB, LOGIN, otp, true, SID));
    }

    private void stored(Instant phone, Instant lastLogin) {
        when(changes.connectedPhone(USER, SID)).thenReturn(true);
        when(users.findByKeycloakSub(SUB))
                .thenReturn(Optional.of(new LoginState(USER, phone, lastLogin, SessionCutoff.NONE)));
    }

    private void connected(Instant at) {
        when(accounts.phonesConnectedAt(SUB)).thenReturn(List.of(at));
    }
}
