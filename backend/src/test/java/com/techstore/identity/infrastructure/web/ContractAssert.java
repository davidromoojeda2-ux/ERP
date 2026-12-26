package com.techstore.identity.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Compara una respuesta con lo que el contrato dice de su operación. */
final class ContractAssert {

    private ContractAssert() {}

    static void follows(OpenApiContract contract, String operationId, HttpResponse<String> response, int status) {
        assertThat(response.statusCode())
                .as(operationId + " " + response.body())
                .isEqualTo(status);
        JsonNode body = response.body().isBlank() ? null : JsonMapper.shared().readTree(response.body());
        assertThat(contract.check(
                        operationId,
                        response.statusCode(),
                        response.headers().firstValue("content-type").orElse(null),
                        body))
                .as(operationId + " " + status + ": " + response.body())
                .isEmpty();
    }
}
