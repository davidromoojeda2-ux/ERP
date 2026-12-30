package com.techstore.identity.infrastructure.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import contract.admin.model.DeviceRow;
import contract.admin.model.UserDetail;
import contract.admin.model.UserRow;
import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * En la ficha y la lista, un dato que falta no se envía: así quien solo asigna perfiles no recibe usuario, estado ni
 * último ingreso, ni siquiera vacíos (FR-034), y el contrato no recibe {@code null} donde no lo acepta.
 */
@Configuration(proxyBeanMethods = false)
class UserJson {

    @Bean
    JsonMapperBuilderCustomizer userJsonWithoutMissingData() {
        return builder -> builder.addMixIn(UserDetail.class, WithoutNulls.class)
                .addMixIn(UserRow.class, WithoutNulls.class)
                .addMixIn(DeviceRow.class, WithoutOwner.class);
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private abstract static class WithoutNulls {}

    /** Solo un celular tiene dueño; el último uso sí va vacío si no lo hay. */
    private abstract static class WithoutOwner {

        @JsonInclude(JsonInclude.Include.NON_NULL)
        abstract String getOwnerName();
    }
}
