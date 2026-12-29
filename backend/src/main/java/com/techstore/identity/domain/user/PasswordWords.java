package com.techstore.identity.domain.user;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Palabras fáciles de dictar para la contraseña temporal (specs/007, research R13) y para reconocer un equipo (specs/009,
 * research R7). Su orden es parte del contrato de la firma: no se cambia.
 */
public record PasswordWords(List<String> words) {

    private static final String RESOURCE = "/identity/palabras-contrasena.txt";

    public PasswordWords {
        words = List.copyOf(words);
        if (words.isEmpty()) {
            throw new IllegalArgumentException("Sin palabras para la contraseña temporal");
        }
    }

    /** @param position desde 0 */
    public String at(int position) {
        return words.get(position);
    }

    /** Las 2 048 de {@code identity/palabras-contrasena.txt}. */
    public static PasswordWords load() {
        try (InputStream input = PasswordWords.class.getResourceAsStream(RESOURCE)) {
            if (input == null) {
                throw new IllegalStateException("Falta " + RESOURCE);
            }
            BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8));
            return new PasswordWords(reader.lines()
                    .map(String::trim)
                    .filter(line -> !line.isEmpty())
                    .toList());
        } catch (IOException failure) {
            throw new UncheckedIOException(failure);
        }
    }
}
