package com.techstore.audit.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.audit.domain.AuditEntry.AuditActor;
import com.techstore.audit.domain.AuditEntry.AuditTarget;
import com.techstore.audit.domain.AuditEntry.Outcome;
import java.time.Instant;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

class AuditChainTest {

    private static final UUID ID = UUID.fromString("01940000-0000-7000-8000-000000000001");
    private static final Instant AT = Instant.parse("2027-02-03T15:20:00.123456789Z");
    private static final AuditActor BEATRIZ = new AuditActor(ID, "Beatriz", "WEB", "Chrome");
    private static final AuditTarget CAJERO = new AuditTarget("PROFILE", ID, "Cajero");
    private static final AuditEntry ENTRY =
            new AuditEntry(ID, AT, BEATRIZ, "profile.updated", CAJERO, Outcome.DONE, "{}", "Campaña");

    /** Deja ver el texto que se sella. */
    private final AuditChain chain = new AuditChain(new Seal() {
        @Override
        public String of(String text) {
            return "sello(" + text + ")";
        }

        @Override
        public int keyId() {
            return 1;
        }
    });

    @Test
    void eachEntryFollowsThePreviousOne() {
        SealedEntry first = chain.append(ChainHead.EMPTY, ENTRY);
        SealedEntry second = chain.append(chain.headAt(first), ENTRY);

        assertThat(first.seq()).isOne();
        assertThat(first.previousHash()).isEqualTo(ChainHead.NO_HASH);
        assertThat(second.seq()).isEqualTo(2);
        assertThat(second.previousHash()).isEqualTo(first.hash());
        assertThat(chain.follows(0, ChainHead.NO_HASH, first)).isTrue();
        assertThat(chain.follows(first.seq(), first.hash(), second)).isTrue();
        assertThat(chain.follows(0, ChainHead.NO_HASH, second))
                .as("falta la primera")
                .isFalse();
    }

    static Stream<AuditEntry> alteredEntries() {
        UUID other = UUID.fromString("01940000-0000-7000-8000-000000000002");
        AuditActor actor = BEATRIZ;
        return Stream.of(
                new AuditEntry(other, AT, actor, "profile.updated", CAJERO, Outcome.DONE, "{}", "Campaña"),
                new AuditEntry(ID, AT.plusMillis(1), actor, "profile.updated", CAJERO, Outcome.DONE, "{}", "Campaña"),
                with(new AuditActor(other, "Beatriz", "WEB", "Chrome")),
                with(new AuditActor(null, "Beatriz", "WEB", "Chrome")),
                with(new AuditActor(ID, "BeatrizW", "EB", "Chrome")),
                with(new AuditActor(ID, "Beatriz", "APP", "Chrome")),
                with(new AuditActor(ID, "Beatriz", "WEB", null)),
                new AuditEntry(ID, AT, actor, "profile.created", CAJERO, Outcome.DONE, "{}", "Campaña"),
                with(new AuditTarget("USER", ID, "Cajero")),
                with(new AuditTarget("PROFILE", other, "Cajero")),
                with(new AuditTarget("PROFILE", ID, "Gerente")),
                new AuditEntry(ID, AT, actor, "profile.updated", CAJERO, Outcome.DENIED, "{}", "Campaña"),
                new AuditEntry(ID, AT, actor, "profile.updated", CAJERO, Outcome.DONE, "{ }", "Campaña"),
                new AuditEntry(ID, AT, actor, "profile.updated", CAJERO, Outcome.DONE, "{}", null));
    }

    private static AuditEntry with(AuditActor actor) {
        return new AuditEntry(ID, AT, actor, "profile.updated", CAJERO, Outcome.DONE, "{}", "Campaña");
    }

    private static AuditEntry with(AuditTarget target) {
        return new AuditEntry(ID, AT, BEATRIZ, "profile.updated", target, Outcome.DONE, "{}", "Campaña");
    }

    @ParameterizedTest
    @MethodSource("alteredEntries")
    void CU19_E56_changingAnyFieldIsNoticed(AuditEntry altered) {
        SealedEntry original = chain.append(ChainHead.EMPTY, ENTRY);

        assertThat(chain.follows(
                        0,
                        ChainHead.NO_HASH,
                        new SealedEntry(1, altered, original.keyId(), original.previousHash(), original.hash())))
                .isFalse();
    }

    @Test
    void CU19_E56_theEndCannotBeMovedBack() {
        SealedEntry first = chain.append(ChainHead.EMPTY, ENTRY);
        ChainHead forged = new ChainHead(first.seq(), first.hash(), "otro sello");

        assertThat(chain.isAuthentic(chain.headAt(first))).isTrue();
        assertThat(chain.isAuthentic(forged)).isFalse();
        assertThat(chain.isAuthentic(new ChainHead(0, first.hash(), null))).isFalse();
        assertThatExceptionOfType(AlteredTrailException.class).isThrownBy(() -> chain.append(forged, ENTRY));
    }

    @Test
    void FR_037_noTextPreventsKeepingTheChange() {
        String long400 = "😀".repeat(400);
        AuditEntry entry = new AuditEntry(
                ID,
                AT,
                new AuditActor(ID, long400, "WEB", long400),
                long400,
                new AuditTarget("PROFILE", ID, long400),
                Outcome.DONE,
                "{\u0000}",
                "Motivo\u0000");

        assertThat(entry.reason()).isEqualTo("Motivo\uFFFD");
        assertThat(entry.detail()).isEqualTo("{\uFFFD}");
        assertThat(entry.action()).isEqualTo("😀".repeat(60));
        assertThat(entry.actor().name()).isEqualTo("😀".repeat(120));
        assertThat(entry.actor().client()).isEqualTo("😀".repeat(60));
        assertThat(entry.target().label()).isEqualTo("😀".repeat(120));
    }

    @Test
    void theTimeHasThePrecisionOfTheDatabase() {
        assertThat(ENTRY.at()).isEqualTo(Instant.parse("2027-02-03T15:20:00.123456Z"));
    }
}
