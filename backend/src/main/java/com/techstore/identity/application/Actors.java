package com.techstore.identity.application;

import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.CurrentAuthorization.Person;
import com.techstore.identity.api.events.Actor;
import com.techstore.identity.application.port.out.CurrentAccount;
import org.springframework.stereotype.Service;

/** Quién hace el cambio, con su nombre de ese momento y su navegador (FR-037). */
@Service
class Actors {

    private final CurrentAuthorization current;
    private final CurrentAccount account;

    Actors(CurrentAuthorization current, CurrentAccount account) {
        this.current = current;
        this.account = account;
    }

    Actor person() {
        Person person = current.person().orElseThrow();
        return new Actor(person.id(), person.name(), Actor.Channel.WEB, account.client());
    }
}
