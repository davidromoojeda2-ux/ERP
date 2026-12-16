# Imagen del servidor (ADR-015). Se construye en GitHub Actions después de `gradlew check bootJar`,
# con el mismo jar que pasó las pruebas: `docker build backend`.
ARG JAVA=eclipse-temurin:25-jre-alpine@sha256:69c2a26e9894016e274c880fa542956d005b3755f84db765145185e87405bd89

FROM ${JAVA} AS capas
WORKDIR /jar
COPY build/libs/techstore-backend-*.jar techstore.jar
RUN java -Djarmode=tools -jar techstore.jar extract --layers --destination capas

FROM ${JAVA}
# Arreglos de seguridad del sistema que la imagen base todavía no trae
RUN apk upgrade --no-cache
WORKDIR /app
# De lo que menos cambia a lo que más: cada publicación descarga solo la última capa
COPY --from=capas /jar/capas/dependencies/ ./
COPY --from=capas /jar/capas/spring-boot-loader/ ./
COPY --from=capas /jar/capas/snapshot-dependencies/ ./
COPY --from=capas /jar/capas/application/ ./
# Los archivos son de root: el servidor los lee y no puede cambiarlos
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=90s --retries=3 \
    CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/health"]
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-XX:+ExitOnOutOfMemoryError", "-jar", "techstore.jar"]
