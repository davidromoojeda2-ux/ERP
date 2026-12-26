package com.techstore.identity.application;

import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.profile.Profile;
import com.techstore.identity.domain.profile.ProfileDiff;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Los cambios de un perfil como se leen en el historial (FR-037). */
final class ProfileText {

    private static final String ON = "Sí";

    private ProfileText() {}

    /** @param before {@code null} si el perfil es nuevo */
    static List<FieldChange> changes(Profile before, Profile after, ProfileDiff diff, PermissionCatalog catalog) {
        List<FieldChange> changes = new ArrayList<>();
        String oldName = before == null ? null : before.name().value();
        if (!after.name().value().equals(oldName)) {
            changes.add(new FieldChange("Nombre", oldName, after.name().value()));
        }
        diff.gained().forEach(action -> changes.add(new FieldChange(catalog.describe(action), null, ON)));
        diff.lost().forEach(action -> changes.add(new FieldChange(catalog.describe(action), ON, null)));
        diff.limits()
                .forEach(change -> changes.add(new FieldChange(
                        label(change.limit()),
                        before == null ? null : amount(change.limit(), change.before()),
                        amount(change.limit(), change.after()))));
        return changes;
    }

    static List<FieldChange> status(boolean active) {
        return List.of(new FieldChange("Estado", statusLabel(!active), statusLabel(active)));
    }

    private static String statusLabel(boolean active) {
        return active ? "Activo" : "Desactivado";
    }

    private static String label(LimitKind limit) {
        return switch (limit) {
            case DISCOUNT_PCT -> "Descuento";
            case VOID_AMOUNT -> "Anulación";
            case RETURN_AMOUNT -> "Devolución";
            case PO_APPROVAL_AMOUNT -> "Aprobación de compras";
        };
    }

    /** Con 0 no puede (FR-010). */
    private static String amount(LimitKind limit, int value) {
        if (value == 0) {
            return "No puede";
        }
        if (limit == LimitKind.DISCOUNT_PCT) {
            return value + " %";
        }
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.ROOT);
        symbols.setGroupingSeparator(' ');
        return "S/ " + new DecimalFormat("#,##0.00", symbols).format(value);
    }
}
