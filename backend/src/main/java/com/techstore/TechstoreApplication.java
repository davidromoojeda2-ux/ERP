package com.techstore;

import java.util.Arrays;
import java.util.stream.Stream;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TechstoreApplication {

    public static void main(String[] args) {
        if (isAdminCommand(args)) {
            // Un comando del equipo técnico (research R18): sin puertos abiertos, y termina al acabar
            System.exit(SpringApplication.exit(SpringApplication.run(TechstoreApplication.class, withoutPorts(args))));
        }
        SpringApplication.run(TechstoreApplication.class, args);
    }

    static boolean isAdminCommand(String... args) {
        return Arrays.stream(args).anyMatch(arg -> arg.startsWith("--techstore.admin="));
    }

    /**
     * Como argumentos, que ganan a las variables de entorno: el servidor arma su web, pero no la publica. Un puerto ya
     * escrito en la orden se quita, porque dos valores del mismo argumento se juntan en vez de reemplazarse.
     */
    static String[] withoutPorts(String... args) {
        return Stream.concat(
                        Arrays.stream(args)
                                .filter(arg -> !arg.startsWith("--server.port=")
                                        && !arg.startsWith("--management.server.port=")),
                        Stream.of("--server.port=-1", "--management.server.port=-1"))
                .toArray(String[]::new);
    }
}
