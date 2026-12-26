package com.techstore.architecture.fixtures.calls.sample.infrastructure.web;

import com.techstore.architecture.fixtures.calls.sample.application.port.in.FirstPort;
import com.techstore.architecture.fixtures.calls.sample.application.port.in.SecondPort;
import com.techstore.shared.web.Calls;
import java.util.function.Supplier;
import org.springframework.web.bind.annotation.GetMapping;

/** No es un controlador de verdad: sin {@code @RestController}, el servidor de las pruebas no lo carga. */
public class SampleOperations extends SampleHelper {
    SecondPort second;
    SampleHelper helper;

    @GetMapping
    @Calls(value = FirstPort.class, method = "execute")
    void good() {
        String value = first.execute();
        second.execute(value);
    }

    @GetMapping
    @Calls(value = FirstPort.class, method = "execute")
    void goodInOneLine() {
        second.execute(first.execute());
    }

    @GetMapping
    @Calls(value = FirstPort.class, method = "execute")
    void goodThroughAnotherClass() {
        second.execute(helper.callsTheFirst());
    }

    @GetMapping
    @Calls(value = FirstPort.class, method = "execute")
    void goodWithAReference() {
        Supplier<String> later = first::execute;
        second.execute(later.get());
    }

    @GetMapping
    @Calls(value = FirstPort.class, method = "execute")
    void goodWithALambda() {
        Supplier<String> later = () -> first.execute();
        second.execute(later.get());
    }

    @GetMapping
    @Calls(SecondPort.class)
    void goodThroughAHelper() {
        help();
    }

    @GetMapping
    void withoutCalls() {
        first.execute();
    }

    @GetMapping
    @Calls(SecondPort.class)
    void namesTheSecond() {
        String value = first.execute();
        second.execute(value);
    }

    @GetMapping
    @Calls(SecondPort.class)
    void namesTheOuterOfTwo() {
        second.execute(first.execute());
    }

    @GetMapping
    @Calls(SecondPort.class)
    void hidesTheFirstInAnotherClass() {
        String value = helper.callsTheFirst();
        second.execute(value);
    }

    @GetMapping
    @Calls(SecondPort.class)
    void hidesTheFirstInItsParent() {
        String value = callsTheFirst();
        second.execute(value);
    }

    @GetMapping
    @Calls(value = FirstPort.class, method = "other")
    void namesAnotherMethod() {
        first.execute();
    }

    @GetMapping
    @Calls(SecondPort.class)
    void callsNothing() {}

    private void help() {
        second.execute("");
    }
}
