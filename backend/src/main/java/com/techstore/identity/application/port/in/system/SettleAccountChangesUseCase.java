package com.techstore.identity.application.port.in.system;

/** Aplica los cambios de contraseña y celular de quien no volvió a Mi cuenta (specs/009, FR-023, R19). */
public interface SettleAccountChangesUseCase {

    void settleAll();
}
