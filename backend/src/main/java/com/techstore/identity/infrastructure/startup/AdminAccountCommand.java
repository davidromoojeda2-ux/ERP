package com.techstore.identity.infrastructure.startup;

import com.techstore.identity.application.port.in.system.AdministratorAccountUseCase;
import com.techstore.identity.application.port.in.system.AdministratorAccountUseCase.IssuedPassword;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ExitCodeGenerator;
import org.springframework.stereotype.Component;

/**
 * {@code --techstore.admin=crear} y {@code --techstore.admin=recuperar} (research R18): el equipo técnico crea la primera
 * cuenta de Administrador o recupera una, sin abrir puertos, y ve la contraseña temporal una sola vez en la consola.
 */
@Component
public class AdminAccountCommand implements ApplicationRunner, ExitCodeGenerator {

    static final String OPTION = "techstore.admin";

    private static final DateTimeFormatter HOUR =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.of("America/Lima"));

    private static final Map<String, String> OPTION_OF_FIELD =
            Map.of("username", "usuario", "displayName", "nombre", "email", "correo");

    private static final Map<String, String> MESSAGES = Map.of(
            "ADMINISTRATOR_EXISTS", "Ya hay un Administrador activo. Usa --techstore.admin=recuperar.",
            "ADMINISTRATOR_NOT_FOUND", "No hay un Administrador activo con ese usuario.",
            "USERNAME_TAKEN", "Ese usuario ya existe. Elige otro.",
            "IDENTITY_PROVIDER_UNAVAILABLE", "Keycloak no responde. Inténtalo de nuevo en unos minutos.");

    private final AdministratorAccountUseCase administrators;
    private int exitCode;

    public AdminAccountCommand(AdministratorAccountUseCase administrators) {
        this.administrators = administrators;
    }

    @Override
    public void run(ApplicationArguments args) {
        exitCode = execute(args);
    }

    @Override
    public int getExitCode() {
        return exitCode;
    }

    int execute(ApplicationArguments args) {
        List<String> action = args.getOptionValues(OPTION);
        if (action == null) {
            return 0;
        }
        try {
            IssuedPassword issued = switch (action.getFirst()) {
                case "crear" ->
                    administrators.createFirst(value(args, "usuario"), value(args, "nombre"), value(args, "correo"));
                case "recuperar" -> administrators.recover(value(args, "usuario"));
                default -> null;
            };
            if (issued == null) {
                System.out.println("Usa --techstore.admin=crear o --techstore.admin=recuperar.");
                return 2;
            }
            show(issued);
            return 0;
        } catch (BusinessException rejected) {
            explain(rejected);
            return 1;
        }
    }

    private void show(IssuedPassword issued) {
        System.out.println("Usuario: " + issued.username());
        System.out.println("Contraseña temporal: " + issued.value());
        System.out.println("Vence: " + HOUR.format(issued.expiresAt()) + " (hora de Lima).");
        System.out.println("Al entrar, la persona crea su propia contraseña. Esta no se vuelve a mostrar.");
    }

    private void explain(BusinessException rejected) {
        if (rejected.errors().isEmpty()) {
            System.out.println(
                    MESSAGES.getOrDefault(rejected.code(), "No se pudo completar: " + rejected.code() + "."));
            return;
        }
        for (FieldError error : rejected.errors()) {
            String option = OPTION_OF_FIELD.getOrDefault(error.field(), error.field());
            System.out.println("--" + OPTION + "." + option + ": " + error.message());
        }
    }

    private static String value(ApplicationArguments args, String name) {
        List<String> values = args.getOptionValues(OPTION + "." + name);
        return values == null || values.isEmpty() ? null : values.getFirst();
    }
}
