package com.techstore.identity.application;

import com.techstore.identity.api.CurrentActor;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.CurrentAuthorization.Person;
import com.techstore.identity.application.port.out.CurrentAccount;
import com.techstore.shared.event.Actor;
import org.springframework.stereotype.Service;

/** Quién hace el cambio, con su nombre de ese momento y su navegador (FR-037). */
@Service
class Actors implements CurrentActor {

    private final CurrentAuthorization current;
    private final CurrentAccount account;

    Actors(CurrentAuthorization current, CurrentAccount account) {
        this.current = current;
        this.account = account;
    }

    @Override
    public Actor get() {
        return person();
    }

    Actor person() {
        Person person = current.person().orElseThrow();
        return new Actor(person.id(), person.name(), Actor.Channel.WEB, account.client());
    }
}
