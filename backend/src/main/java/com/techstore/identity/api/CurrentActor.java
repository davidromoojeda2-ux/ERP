package com.techstore.identity.api;

import com.techstore.shared.event.Actor;

/** Quién hace el cambio, para los eventos e historiales de los demás módulos. */
public interface CurrentActor {

    /** La persona de la sesión, con su nombre de ese momento y su navegador. */
    Actor get();
}
