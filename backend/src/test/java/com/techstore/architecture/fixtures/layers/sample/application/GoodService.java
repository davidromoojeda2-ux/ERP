package com.techstore.architecture.fixtures.layers.sample.application;

@org.springframework.transaction.annotation.Transactional
public class GoodService {
    com.techstore.architecture.fixtures.layers.sample.domain.Pure pure;
    com.techstore.architecture.fixtures.layers.other.api.OtherApi other;
    com.techstore.architecture.fixtures.layers.sample.application.port.out.OutPort port;
}
