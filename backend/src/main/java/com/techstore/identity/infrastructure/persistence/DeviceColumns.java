package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.domain.device.DeviceAssignment;
import com.techstore.identity.domain.device.DeviceName;
import com.techstore.identity.domain.device.DeviceUse;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;

/** Lo que el equipo copia de su código: mismas columnas en las dos tablas. */
final class DeviceColumns {

    private DeviceColumns() {}

    static DeviceAssignment assignment(ResultSet rs) throws SQLException {
        return new DeviceAssignment(
                rs.getObject("branch_id", UUID.class),
                rs.getString("branch_name"),
                DeviceUse.valueOf(rs.getString("use")),
                new DeviceName(rs.getString("name")),
                rs.getObject("assigned_user_id", UUID.class));
    }
}
