package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.DeviceView;
import com.techstore.identity.application.port.in.DeviceView.Named;
import com.techstore.identity.application.port.in.DeviceView.Step;
import com.techstore.identity.application.port.in.MyDevice;
import com.techstore.identity.application.port.in.ViewDevicesUseCase.DevicePage;
import com.techstore.identity.application.port.in.ViewDevicesUseCase.DeviceRow;
import contract.admin.model.DeviceDetail;
import contract.admin.model.DeviceStatus;
import contract.admin.model.DeviceUse;
import contract.admin.model.NamedRef;
import contract.admin.model.Signature;

/** De los casos de uso de equipos a los dos contratos. */
final class DeviceMapping {

    private DeviceMapping() {}

    static DeviceDetail detail(DeviceView view) {
        return new DeviceDetail(
                view.id(),
                view.name(),
                named(view.branch()),
                DeviceUse.fromValue(view.use().name()),
                DeviceStatus.fromValue(view.state().name()),
                view.model(),
                named(view.owner()),
                view.words(),
                UserMapping.time(view.lastSeenAt()),
                signature(view.codeCreated()),
                UserMapping.time(view.registeredAt()),
                signature(view.decided()),
                signature(view.removed()),
                view.removalReason(),
                view.allowedActions().stream()
                        .map(action -> DeviceDetail.AllowedActionsEnum.fromValue(action.name()))
                        .toList());
    }

    static contract.admin.model.DevicePage page(DevicePage page) {
        return new contract.admin.model.DevicePage(
                page.items().stream().map(DeviceMapping::row).toList(), page.page(), page.size(), page.total());
    }

    static contract.mobile.model.MyDevice mine(MyDevice device) {
        return new contract.mobile.model.MyDevice(
                device.id(),
                device.name(),
                device.branchName(),
                contract.mobile.model.DeviceUse.fromValue(device.use().name()),
                device.approved()
                        ? contract.mobile.model.MyDevice.StatusEnum.ACTIVE
                        : contract.mobile.model.MyDevice.StatusEnum.PENDING,
                device.words());
    }

    private static contract.admin.model.DeviceRow row(DeviceRow row) {
        return new contract.admin.model.DeviceRow(
                        row.id(),
                        row.name(),
                        named(row.branch()),
                        DeviceUse.fromValue(row.use().name()),
                        DeviceStatus.fromValue(row.state().name()),
                        UserMapping.time(row.lastSeenAt()))
                .ownerName(row.ownerName());
    }

    private static NamedRef named(Named named) {
        return named == null ? null : new NamedRef(named.id(), named.name());
    }

    private static Signature signature(Step step) {
        return step == null ? null : new Signature(step.by(), UserMapping.time(step.at()));
    }
}
