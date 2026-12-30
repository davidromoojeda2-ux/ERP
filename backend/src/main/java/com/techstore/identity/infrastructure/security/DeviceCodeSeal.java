package com.techstore.identity.infrastructure.security;

import com.techstore.identity.application.port.out.CodeSeal;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

/** HMAC-SHA256 con {@code TECHSTORE_DEVICE_CODE_KEY}. */
@Component
@EnableConfigurationProperties(DeviceCodeProperties.class)
class DeviceCodeSeal implements CodeSeal {

    private static final String ALGORITHM = "HmacSHA256";

    private final SecretKeySpec key;

    DeviceCodeSeal(DeviceCodeProperties properties) {
        this.key = new SecretKeySpec(properties.key().getBytes(StandardCharsets.UTF_8), ALGORITHM);
    }

    @Override
    public byte[] of(String code) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            return mac.doFinal(code.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
