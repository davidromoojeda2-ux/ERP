# Keycloak de staging y producción, con la página de ingreso dentro (H1-20): si faltara, Keycloak mostraría la suya sin avisar.
# Se construye en GitHub Actions: `docker build infra/keycloak`. La versión es la misma de infra/compose/compose.yml.
FROM quay.io/keycloak/keycloak:26.8.2
COPY themes/techstore /opt/keycloak/themes/techstore
# Una sola copia: sin caché entre servidores
ENV KC_DB=postgres KC_HEALTH_ENABLED=true KC_CACHE=local
RUN /opt/keycloak/bin/kc.sh build
CMD ["start", "--optimized"]
