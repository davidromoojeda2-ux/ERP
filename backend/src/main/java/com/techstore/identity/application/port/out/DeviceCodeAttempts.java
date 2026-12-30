package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.device.CodeBrake;
import java.time.Instant;
import java.util.Optional;

/** Freno a los códigos incorrectos, por equipo y para todos (research R6). */
public interface DeviceCodeAttempts {

    /** El conteo de todos. */
    String EVERYONE = "*";

    Optional<CodeBrake> find(String source);

    /** Lo crea si falta. Quien llegue después espera a que termine esta transacción. */
    CodeBrake lock(String source, Instant now);

    void save(String source, CodeBrake brake);

    void forget(String source);
}
