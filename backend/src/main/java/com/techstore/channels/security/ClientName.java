package com.techstore.channels.security;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Navegador y equipo en palabras, de una lista cerrada: lo que no está en ella no se nombra. */
public final class ClientName {

    // Varios navegadores dicen ser también los de abajo: rige el primero
    private static final List<Name> BROWSERS = List.of(
            new Name("Edg", "Edge"),
            new Name("OPR/", "Opera"),
            new Name("Firefox/", "Firefox"),
            new Name("Chrome/", "Chrome"),
            new Name("CriOS/", "Chrome"),
            new Name("FxiOS/", "Firefox"),
            new Name("Safari/", "Safari"));

    private static final List<Name> SYSTEMS = List.of(
            new Name("Windows", "Windows"),
            new Name("Android", "Android"),
            new Name("iPhone", "iPhone"),
            new Name("iPad", "iPad"),
            new Name("Mac OS", "Mac"),
            new Name("Linux", "Linux"));

    private record Name(String mark, String text) {}

    private ClientName() {}

    /** @return por ejemplo «Chrome en Windows», o {@code null} si no se reconoce nada */
    public static String of(String userAgent) {
        String name = Stream.of(find(BROWSERS, userAgent), find(SYSTEMS, userAgent))
                .flatMap(Optional::stream)
                .collect(Collectors.joining(" en "));
        return name.isEmpty() ? null : name;
    }

    private static Optional<String> find(List<Name> names, String userAgent) {
        return names.stream()
                .filter(name -> userAgent != null && userAgent.contains(name.mark()))
                .map(Name::text)
                .findFirst();
    }
}
