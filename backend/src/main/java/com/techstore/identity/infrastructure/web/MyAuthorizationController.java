package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.GetMyAuthorizationUseCase;
import com.techstore.identity.application.port.in.MyAuthorization.BranchAccess;
import contract.admin.api.AuthorizationApi;
import contract.admin.model.Limits;
import contract.admin.model.MenuModule;
import contract.admin.model.MyAuthorization;
import contract.admin.model.MyAuthorizationBranchesInner;
import java.util.List;
import java.util.TreeSet;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Mis accesos. Todavía no cumple toda la {@link AuthorizationApi}: el aviso de la designación llega con la historia 7
 * (specs/007, T082).
 */
@RestController
class MyAuthorizationController {

    private final GetMyAuthorizationUseCase useCase;

    MyAuthorizationController(GetMyAuthorizationUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping(AuthorizationApi.PATH_GET_MY_AUTHORIZATION)
    ResponseEntity<MyAuthorization> getMyAuthorization() {
        var mine = useCase.execute();
        var modules = mine.modules().stream()
                .map(module -> new MenuModule(module.code(), module.name()).group(module.group()))
                .toList();
        var branches =
                mine.branches().stream().map(MyAuthorizationController::branch).toList();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new MyAuthorization(mine.administrator(), modules, mine.availableModules(), branches, List.of()));
    }

    private static MyAuthorizationBranchesInner branch(BranchAccess access) {
        var limits = access.grants().limits();
        return new MyAuthorizationBranchesInner(
                access.branch().id(),
                access.branch().name(),
                new TreeSet<>(access.grants().permissions()),
                new Limits()
                        .discountPct(limits.discountPct())
                        .voidAmount(limits.voidAmount())
                        .returnAmount(limits.returnAmount())
                        .poApprovalAmount(limits.poApprovalAmount()));
    }
}
