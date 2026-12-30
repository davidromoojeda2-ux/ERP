package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.GetMyDeviceUseCase;
import com.techstore.identity.application.port.in.RegisterDeviceUseCase;
import com.techstore.identity.application.port.in.RegisterDeviceUseCase.RegisterDeviceCommand;
import com.techstore.identity.application.port.in.RegisterDeviceUseCase.Registration;
import com.techstore.shared.web.Calls;
import contract.mobile.api.DevicesApi;
import contract.mobile.model.DeviceRegistration;
import contract.mobile.model.MyDevice;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Lo que un equipo hace sin una persona (contracts/openapi/mobile-api.yaml, tag Devices). */
@RestController
class MobileDevicesController {

    private final RegisterDeviceUseCase registerDevice;
    private final GetMyDeviceUseCase getMyDevice;

    MobileDevicesController(RegisterDeviceUseCase registerDevice, GetMyDeviceUseCase getMyDevice) {
        this.registerDevice = registerDevice;
        this.getMyDevice = getMyDevice;
    }

    @PostMapping(DevicesApi.PATH_REGISTER_DEVICE)
    @Calls(RegisterDeviceUseCase.class)
    ResponseEntity<MyDevice> registerDevice(@Valid @RequestBody DeviceRegistration body) {
        Registration registration = registerDevice.execute(new RegisterDeviceCommand(body.getCode(), body.getModel()));
        return ResponseEntity.status(registration.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .cacheControl(CacheControl.noStore())
                .body(DeviceMapping.mine(registration.device()));
    }

    @GetMapping(DevicesApi.PATH_GET_MY_DEVICE)
    @Calls(GetMyDeviceUseCase.class)
    ResponseEntity<MyDevice> getMyDevice() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(DeviceMapping.mine(getMyDevice.execute()));
    }
}
