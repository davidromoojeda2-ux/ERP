package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.techstore.identity.api.OpenSessions;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.application.port.out.AccountProvider.CredentialKind;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;

/** Una falla con una persona, con el historial o con Keycloak no deja abiertas las sesiones de las demás (R19). */
class SettleAccountChangesTest {

    private final AccountProvider accounts = mock(AccountProvider.class);
    private final AccountChanges changes = mock(AccountChanges.class);
    private final AccountChangeWriter writer = mock(AccountChangeWriter.class);
    private final OpenSessions sessions = mock(OpenSessions.class);
    private final SettleAccountChanges settle = new SettleAccountChanges(accounts, changes, writer, sessions);

    private final CredentialChange ana = password();
    private final CredentialChange luis = password();

    @Test
    void anUnexpectedErrorWithOnePersonDoesNotStopTheOthers() {
        found(ana, luis);
        doThrow(new DataAccessResourceFailureException("sin base")).when(writer).decide(ana, List.of(), null);

        assertThatCode(settle::settleAll).doesNotThrowAnyException();

        verify(writer).decide(luis, List.of(), null);
    }

    @Test
    void withoutTheListOfSessionsTheChangeIsAppliedAnyway() {
        found(ana);
        when(sessions.of(any())).thenThrow(new DataAccessResourceFailureException("sin MongoDB"));

        settle.settleAll();

        verify(writer).decide(ana, List.of(), null);
    }

    @Test
    void ifKeycloakDoesNotAnswerItWaitsForTheNextRound() {
        when(accounts.credentialChanges(any()))
                .thenThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"));

        assertThatCode(settle::settleAll).doesNotThrowAnyException();
    }

    private void found(CredentialChange... found) {
        when(accounts.credentialChanges(any())).thenReturn(List.of(found));
        when(changes.decided(any())).thenReturn(Set.of());
    }

    private static CredentialChange password() {
        return new CredentialChange(
                UUID.randomUUID(), UUID.randomUUID(), CredentialKind.PASSWORD, Instant.now(), "sid", false);
    }
}
