package com.techstore.identity.domain.device;

import java.util.Locale;
import java.util.Optional;
import java.util.random.RandomGenerator;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Cómo se escribe un código de registro: 8 caracteres entre 28 que no se confunden al dictarlos o copiarlos (FR-002,
 * research R5).
 */
public final class CodeText {

    /** Sin 0, O, 1, I, L, B, S ni Z. */
    private static final String ALPHABET = "23456789ACDEFGHJKMNPQRTUVWXY";

    private static final int LENGTH = 8;
    private static final Pattern VALID = Pattern.compile("[" + ALPHABET + "]{" + LENGTH + "}");
    private static final Pattern SEPARATORS = Pattern.compile("[\\s\\p{Z}-]+");

    private CodeText() {}

    /** @param random debe ser uno que no se pueda adivinar */
    public static String random(RandomGenerator random) {
        return random.ints(LENGTH, 0, ALPHABET.length())
                .mapToObj(ALPHABET::charAt)
                .map(String::valueOf)
                .collect(Collectors.joining());
    }

    /**
     * Lo que escribió la persona, sin espacios ni guiones y en mayúsculas (FR-003).
     *
     * @return vacío si no puede ser un código
     */
    public static Optional<String> normalize(String typed) {
        if (typed == null) {
            return Optional.empty();
        }
        String code = SEPARATORS.matcher(typed).replaceAll("").toUpperCase(Locale.ROOT);
        return Optional.of(code).filter(text -> VALID.matcher(text).matches());
    }
}
