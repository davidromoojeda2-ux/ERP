package com.techstore.identity.application;

import com.techstore.identity.application.port.in.ListDeviceOwnersUseCase;
import com.techstore.identity.application.port.out.DeviceCodeStore;
import com.techstore.identity.domain.user.SearchKey;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
class ListDeviceOwners implements ListDeviceOwnersUseCase {

    /** Para elegir en una lista corta; quien no ve a la persona, escribe su nombre. */
    private static final int MAX = 20;

    private final DeviceCodeStore codes;

    ListDeviceOwners(DeviceCodeStore codes) {
        this.codes = codes;
    }

    @Override
    public List<DeviceOwner> execute(UUID branchId, String text) {
        return codes.owners(branchId, text == null || text.isBlank() ? null : SearchKey.of(text), MAX);
    }
}
