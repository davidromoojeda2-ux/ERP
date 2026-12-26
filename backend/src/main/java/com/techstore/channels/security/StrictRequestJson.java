package com.techstore.channels.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.converter.json.JacksonJsonHttpMessageConverter;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.MapperFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * Lo que llega a un controlador se lee tal como lo dice el contrato (RNF-29): 15.5 o "20" donde va un entero, o un
 * campo que no existe, es un error de ese dato. Sin esto, un límite mal escrito se guardaba como 0 sin avisar.
 *
 * <p>Solo para las solicitudes: los eventos guardados se siguen leyendo aunque una versión anterior tuviera otro campo.
 */
@Configuration(proxyBeanMethods = false)
class StrictRequestJson {

    @Bean
    JacksonJsonHttpMessageConverter strictJsonConverter(JsonMapper json) {
        return converter(json);
    }

    static JacksonJsonHttpMessageConverter converter(JsonMapper json) {
        return new JacksonJsonHttpMessageConverter(json.rebuild()
                .disable(MapperFeature.ALLOW_COERCION_OF_SCALARS)
                .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT)
                .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .build());
    }
}
