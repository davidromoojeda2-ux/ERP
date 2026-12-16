package com.techstore.audit.infrastructure.persistence;

import com.techstore.audit.application.port.out.EntryDetail;
import com.techstore.audit.domain.Change;
import java.util.List;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Usa su propio formato: el de la API puede cambiar, y este texto queda guardado. */
@Component
class JsonEntryDetail implements EntryDetail {

    private static final JsonMapper JSON = new JsonMapper();

    @Override
    public String ofChanges(List<Change> changes) {
        ObjectNode detail = JSON.createObjectNode();
        ArrayNode list = detail.putArray("changes");
        for (Change change : changes) {
            list.addObject()
                    .put("field", change.field())
                    .put("before", change.before())
                    .put("after", change.after());
        }
        return detail.toString();
    }

    @Override
    public String ofDenial(String code) {
        return JSON.createObjectNode().put("code", code).toString();
    }
}
