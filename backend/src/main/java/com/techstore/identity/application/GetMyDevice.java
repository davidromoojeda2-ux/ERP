package com.techstore.identity.application;

import com.techstore.identity.application.port.in.GetMyDeviceUseCase;
import com.techstore.identity.application.port.in.MyDevice;
import com.techstore.identity.application.port.out.CurrentDevice;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.application.port.out.DeviceStore.StoredDevice;
import org.springframework.stereotype.Service;

@Service
class GetMyDevice implements GetMyDeviceUseCase {

    private final CurrentDevice current;
    private final DeviceStore devices;
    private final DeviceViews views;

    GetMyDevice(CurrentDevice current, DeviceStore devices, DeviceViews views) {
        this.current = current;
        this.devices = devices;
        this.views = views;
    }

    @Override
    public MyDevice execute() {
        return current.get()
                .flatMap(caller -> devices.findByKeyId(caller.keyId()))
                .map(StoredDevice::device)
                .map(views::mine)
                .orElseThrow(DeviceDenied::unknown);
    }
}
