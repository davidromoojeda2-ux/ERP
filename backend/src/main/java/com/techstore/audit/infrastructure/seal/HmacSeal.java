package com.techstore.audit.infrastructure.seal;

import com.techstore.audit.domain.Seal;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

/** HMAC-SHA256 con {@code TECHSTORE_AUDIT_KEY}. */
@Component
@EnableConfigurationProperties(AuditProperties.class)
class HmacSeal implements Seal {

    private static final String ALGORITHM = "HmacSHA256";

    private final SecretKeySpec key;

    HmacSeal(AuditProperties properties) {
        this.key = new SecretKeySpec(properties.key().getBytes(StandardCharsets.UTF_8), ALGORITHM);
    }

    @Override
    public String of(String text) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            return HexFormat.of().formatHex(mac.doFinal(text.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** La única clave por ahora. Cada entrada guarda con cuál se selló, para cuando se cambie. */
    @Override
    public int keyId() {
        return 1;
    }
}
