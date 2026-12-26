package com.techstore.architecture.fixtures.calls.sample.infrastructure.web;

import com.techstore.architecture.fixtures.calls.sample.application.port.in.FirstPort;

class SampleHelper {
    FirstPort first;

    String callsTheFirst() {
        return first.execute();
    }
}
