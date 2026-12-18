package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import java.util.List;
import java.util.Set;

/** Módulos publicados. */
public interface MenuModules {

    /** Los que se abren con alguno de esos permisos, en el orden del menú. */
    List<MenuModule> openedBy(Set<String> permissions);
}
