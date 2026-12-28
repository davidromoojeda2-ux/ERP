package com.techstore.channels.webbff;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.ObjectInputFilter;
import java.io.ObjectInputStream;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.bson.Document;
import org.mongodb.spring.session.JdkMongoSessionConverter;
import org.mongodb.spring.session.MongoIndexedSessionRepository;
import org.mongodb.spring.session.MongoSession;
import org.springframework.core.serializer.support.SerializationFailedException;
import org.springframework.core.serializer.support.SerializingConverter;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoOperations;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;

/**
 * Sesiones en MongoDB en las que cerrar es definitivo (FR-006). La librería vuelve a insertar una sesión borrada si una
 * solicitud que ya estaba en curso la guarda después; por eso cada cierre deja una marca que se revisa al leer.
 */
class WebSessions extends MongoIndexedSessionRepository {

    static final String COLLECTION = "web_session";

    private static final String CLOSED = "web_session_closed";

    /** Donde la librería guarda de quién es cada sesión. */
    private static final String OWNER = "principal";

    /** Una sesión revivida no se puede usar, así que vence antes que su marca. */
    private static final int MARK_LIFE_FACTOR = 2;

    /** Textos y, durante el ingreso, la solicitud de Spring Security. */
    private static final ObjectInputFilter ALLOWED = ObjectInputFilter.Config.createFilter(
            "maxdepth=20;java.base/*;org.springframework.security.oauth2.core.**;!*");

    private final MongoOperations mongo;
    private final Duration unused;

    WebSessions(MongoOperations mongo, Duration unused) {
        super(mongo);
        this.mongo = mongo;
        this.unused = unused;
        setCollectionName(COLLECTION);
        setDefaultMaxInactiveInterval(unused);
        JdkMongoSessionConverter converter =
                new JdkMongoSessionConverter(new SerializingConverter(), WebSessions::readAllowed, unused);
        converter.setIndexResolver(WebSessions::owner);
        setMongoSessionConverter(converter);
    }

    @Override
    public void afterPropertiesSet() {
        super.afterPropertiesSet();
        mongo.indexOps(CLOSED).createIndex(new Index("expireAt", Sort.Direction.ASC).expire(Duration.ZERO));
        mongo.indexOps(COLLECTION).createIndex(new Index(OWNER, Sort.Direction.ASC));
    }

    /** La cuenta de Keycloak va fuera de los datos serializados: así se encuentran las sesiones de una persona. */
    private static Map<String, String> owner(Session session) {
        String sub = session.getAttribute(WebSecurityContextRepository.SUB);
        return sub == null ? Map.of() : Map.of(FindByIndexNameSessionRepository.PRINCIPAL_NAME_INDEX_NAME, sub);
    }

    /** Las abiertas de esa cuenta; ni cerradas, ni vencidas, ni ilegibles. */
    List<MongoSession> openOf(UUID keycloakSub) {
        Query ofPerson = Query.query(Criteria.where(OWNER).is(keycloakSub.toString()));
        ofPerson.fields().include("_id");
        return mongo.find(ofPerson, Document.class, COLLECTION).stream()
                .map(found -> findById(found.getString("_id")))
                .filter(Objects::nonNull)
                .toList();
    }

    @Override
    public MongoSession findById(String id) {
        try {
            MongoSession session = super.findById(id);
            // La marca se lee después: así también se ve un cierre ocurrido mientras tanto
            return session == null || mongo.findById(id, Document.class, CLOSED) != null ? null : session;
        } catch (SerializationFailedException unreadable) {
            deleteById(id);
            return null;
        }
    }

    @Override
    public void deleteById(String id) {
        Instant end = Instant.now().plus(unused.multipliedBy(MARK_LIFE_FACTOR));
        mongo.save(new Document("_id", id).append("expireAt", end), CLOSED);
        // Sin leerla antes, como hace la librería: una ilegible también se debe poder borrar
        mongo.remove(Query.query(Criteria.where("_id").is(id)), COLLECTION);
    }

    private static Object readAllowed(byte[] saved) {
        try (ObjectInputStream input = new ObjectInputStream(new ByteArrayInputStream(saved))) {
            input.setObjectInputFilter(ALLOWED);
            return input.readObject();
        } catch (IOException | ClassNotFoundException unreadable) {
            throw new SerializationFailedException("Sesión ilegible", unreadable);
        }
    }
}
