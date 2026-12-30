package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.CancelDeviceCodeUseCase;
import com.techstore.identity.application.port.in.CreateDeviceCodeUseCase;
import com.techstore.identity.application.port.in.CreateDeviceCodeUseCase.CreateDeviceCodeCommand;
import com.techstore.identity.application.port.in.CreateDeviceCodeUseCase.CreatedDeviceCode;
import com.techstore.identity.application.port.in.DecideDeviceUseCase;
import com.techstore.identity.application.port.in.DeviceView;
import com.techstore.identity.application.port.in.ListDeviceOwnersUseCase;
import com.techstore.identity.application.port.in.ViewDevicesUseCase;
import com.techstore.identity.domain.device.DeviceUse;
import com.techstore.shared.web.Calls;
import contract.admin.api.DevicesApi;
import contract.admin.model.DeviceCode;
import contract.admin.model.DeviceCodeCreate;
import contract.admin.model.DeviceDetail;
import contract.admin.model.DeviceOwners;
import contract.admin.model.DevicePage;
import contract.admin.model.NamedRef;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Operaciones de equipos en la web (contracts/openapi/admin-api.yaml, tag Devices). */
@RestController
class DevicesController {

    private final ListDeviceOwnersUseCase listDeviceOwners;
    private final CreateDeviceCodeUseCase createDeviceCode;
    private final CancelDeviceCodeUseCase cancelDeviceCode;
    private final ViewDevicesUseCase viewDevices;
    private final DecideDeviceUseCase decideDevice;

    DevicesController(
            ListDeviceOwnersUseCase listDeviceOwners,
            CreateDeviceCodeUseCase createDeviceCode,
            CancelDeviceCodeUseCase cancelDeviceCode,
            ViewDevicesUseCase viewDevices,
            DecideDeviceUseCase decideDevice) {
        this.listDeviceOwners = listDeviceOwners;
        this.createDeviceCode = createDeviceCode;
        this.cancelDeviceCode = cancelDeviceCode;
        this.viewDevices = viewDevices;
        this.decideDevice = decideDevice;
    }

    @GetMapping(DevicesApi.PATH_LIST_DEVICE_OWNERS)
    @Calls(ListDeviceOwnersUseCase.class)
    ResponseEntity<DeviceOwners> listDeviceOwners(
            @RequestParam("branchId") UUID branchId, @RequestParam(name = "q", required = false) String q) {
        UserSearchParams.checkText(q);
        return ResponseEntity.ok(new DeviceOwners(listDeviceOwners.execute(branchId, q).stream()
                .map(owner -> new NamedRef(owner.id(), owner.name()))
                .toList()));
    }

    /** El código se muestra una sola vez: ni el navegador ni un proxy guardan esta respuesta. */
    @PostMapping(DevicesApi.PATH_CREATE_DEVICE_CODE)
    @Calls(CreateDeviceCodeUseCase.class)
    ResponseEntity<DeviceCode> createDeviceCode(@Valid @RequestBody DeviceCodeCreate body) {
        CreatedDeviceCode created = createDeviceCode.execute(new CreateDeviceCodeCommand(
                body.getBranchId(), DeviceUse.valueOf(body.getUse().getValue()), body.getName(), body.getOwnerId()));
        return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(new DeviceCode(created.id(), created.code(), UserMapping.time(created.expiresAt())));
    }

    @PostMapping(DevicesApi.PATH_CANCEL_DEVICE_CODE)
    @Calls(CancelDeviceCodeUseCase.class)
    ResponseEntity<Void> cancelDeviceCode(@PathVariable("codeId") UUID codeId) {
        cancelDeviceCode.execute(codeId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping(DevicesApi.PATH_LIST_DEVICES)
    @Calls(value = ViewDevicesUseCase.class, method = "list")
    ResponseEntity<DevicePage> listDevices(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "50") int size) {
        UserSearchParams.check(null, page, size);
        return ResponseEntity.ok(DeviceMapping.page(viewDevices.list(page, size)));
    }

    @GetMapping(DevicesApi.PATH_GET_DEVICE)
    @Calls(value = ViewDevicesUseCase.class, method = "get")
    ResponseEntity<DeviceDetail> getDevice(@PathVariable("deviceId") UUID deviceId) {
        return detail(viewDevices.get(deviceId));
    }

    @PostMapping(DevicesApi.PATH_APPROVE_DEVICE)
    @Calls(value = DecideDeviceUseCase.class, method = "approve")
    ResponseEntity<DeviceDetail> approveDevice(@PathVariable("deviceId") UUID deviceId) {
        return detail(decideDevice.approve(deviceId));
    }

    @PostMapping(DevicesApi.PATH_REJECT_DEVICE)
    @Calls(value = DecideDeviceUseCase.class, method = "reject")
    ResponseEntity<DeviceDetail> rejectDevice(@PathVariable("deviceId") UUID deviceId) {
        return detail(decideDevice.reject(deviceId));
    }

    /** Puede llevar las tres palabras. */
    private static ResponseEntity<DeviceDetail> detail(DeviceView view) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(DeviceMapping.detail(view));
    }
}
