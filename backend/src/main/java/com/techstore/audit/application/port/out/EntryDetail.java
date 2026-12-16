package com.techstore.audit.application.port.out;

import com.techstore.audit.domain.Change;
import java.util.List;

/** Escribe en JSON lo que cambió. */
public interface EntryDetail {

    String ofChanges(List<Change> changes);

    String ofDenial(String code);
}
