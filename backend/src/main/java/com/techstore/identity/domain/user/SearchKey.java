package com.techstore.identity.domain.user;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Texto para buscar sin distinguir tildes ni mayúsculas (FR-019, research R16). */
public final class SearchKey {

    private static final Pattern MARKS = Pattern.compile("\\p{M}+");

    private SearchKey() {}

    /**
     * Las partes unidas por un espacio, sin tildes y en minúsculas. Al final las letras se vuelven a juntar: en otros
     * alfabetos quedaban separadas y la clave ya no cabía en su columna.
     */
    public static String of(String... parts) {
        String joined = String.join(" ", parts).trim();
        String withoutMarks =
                MARKS.matcher(Normalizer.normalize(joined, Normalizer.Form.NFD)).replaceAll("");
        return Normalizer.normalize(withoutMarks, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
    }
}
