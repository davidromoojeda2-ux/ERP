package com.techstore.channels.mobileapi;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * El servidor no arranca en producción mientras {@code /mobile/**} no exija la firma del dispositivo (ADR-004, excepción
 * de H1). Actúa antes de crear nada, así que tampoco toca la base. Se quita cuando llegue esa firma (RF-SEC-07).
 */
@Component
class DeviceSignatureGuard implements BeanFactoryPostProcessor, EnvironmentAware {

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory beans) {
        if (environment.acceptsProfiles(Profiles.of("prod"))) {
            throw new IllegalStateException(
                    "La app todavía no envía la firma del dispositivo: este servidor no puede usarse en producción");
        }
    }
}
