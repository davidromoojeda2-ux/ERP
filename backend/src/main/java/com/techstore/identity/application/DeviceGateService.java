package com.techstore.identity.application;

import com.techstore.identity.api.AppDevice;
import com.techstore.identity.api.DeviceGate;
import com.techstore.identity.api.SignedCall;
import com.techstore.identity.application.port.out.DeviceRequests;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.application.port.out.DeviceStore.StoredDevice;
import com.techstore.identity.domain.device.DeviceKey;
import com.techstore.identity.domain.device.SignedRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * Revisa la firma en el orden de research R8. Un equipo quitado se entera aunque su hora esté mal, y nada se guarda sin
 * una firma buena.
 */
@Service
class DeviceGateService implements DeviceGate {

    /** {@code v=1;k=<huella>;t=<segundos>;n=<número>;s=<firma>}. */
    private static final Pattern HEADER =
            Pattern.compile("v=1;k=([A-Za-z0-9_-]{43});t=([0-9]{1,15});n=([A-Za-z0-9_-]{22});s=([A-Za-z0-9_-]{1,96})");

    private static final Duration CLOCK_TOLERANCE = Duration.ofMinutes(5);

    /** Con un plazo de 24 horas para «Sin conexión», 5 minutos no cambian nada (research R10). */
    private static final Duration BETWEEN_SEEN = Duration.ofMinutes(5);

    private record Proof(String keyId, String timestamp, String nonce, String signature) {}

    private final DeviceStore devices;
    private final DeviceRequests requests;

    DeviceGateService(DeviceStore devices, DeviceRequests requests) {
        this.devices = devices;
        this.requests = requests;
    }

    @Override
    public AppDevice enrolling(SignedCall call) {
        Proof proof = proof(call);
        DeviceKey key = key(call.publicKey());
        if (!key.id().equals(proof.keyId())) {
            throw DeviceDenied.unverified();
        }
        return check(call, proof, key, devices.findByKeyId(proof.keyId()));
    }

    @Override
    public AppDevice registered(SignedCall call) {
        Proof proof = proof(call);
        StoredDevice known = devices.findByKeyId(proof.keyId()).orElseThrow(DeviceDenied::unknown);
        return check(call, proof, known.device().key(), Optional.of(known));
    }

    private AppDevice check(SignedCall call, Proof proof, DeviceKey key, Optional<StoredDevice> known) {
        SignedRequest request = new SignedRequest(
                call.method(),
                call.target(),
                proof.timestamp(),
                proof.nonce(),
                call.body(),
                call.authorization(),
                call.idempotencyKey(),
                call.ifMatch(),
                call.contentType());
        if (!request.isSignedBy(key, proof.signature())) {
            throw DeviceDenied.unverified();
        }
        if (known.filter(stored -> stored.device().status().isFinal()).isPresent()) {
            throw DeviceDenied.removed();
        }
        Instant now = Instant.now();
        Instant sentAt = Instant.ofEpochSecond(Long.parseLong(proof.timestamp()));
        if (Duration.between(sentAt, now).abs().compareTo(CLOCK_TOLERANCE) > 0) {
            throw DeviceDenied.clock();
        }
        if (!requests.firstUse(proof.keyId(), Base64.getUrlDecoder().decode(proof.nonce()), now)) {
            throw DeviceDenied.unverified();
        }
        known.ifPresent(stored -> markSeen(stored, now));
        return new AppDevice(
                known.map(stored -> stored.device().id()).orElse(null),
                proof.keyId(),
                Base64.getUrlEncoder().withoutPadding().encodeToString(key.encoded()));
    }

    private void markSeen(StoredDevice stored, Instant now) {
        if (stored.lastSeenAt() == null || stored.lastSeenAt().isBefore(now.minus(BETWEEN_SEEN))) {
            devices.markSeen(stored.device().id(), now);
        }
    }

    private static Proof proof(SignedCall call) {
        Matcher header = HEADER.matcher(call.signature() == null ? "" : call.signature());
        if (!header.matches()) {
            throw DeviceDenied.unverified();
        }
        return new Proof(header.group(1), header.group(2), header.group(3), header.group(4));
    }

    private static DeviceKey key(String publicKey) {
        try {
            return DeviceKey.of(publicKey);
        } catch (IllegalArgumentException notAKey) {
            throw DeviceDenied.unverified();
        }
    }
}
