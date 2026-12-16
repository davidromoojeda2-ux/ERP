package com.techstore.audit.application.port.in.system;

/** Agrega un cambio al registro. Repetirlo con el mismo {@code eventId} no agrega otro. */
public interface RecordEntryUseCase {

    void execute(ChangeRecord change);
}
