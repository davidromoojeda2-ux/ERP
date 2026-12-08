# Research: Entorno local (H1-01)

## R1. Versiones
- **Decisión:** PostgreSQL 18.7, Keycloak 26.8.2 y MongoDB 8.0.38, por etiqueta exacta.
- **Por qué:** PostgreSQL 18 es la versión de Testcontainers en el proyecto. MongoDB 8.0 es una rama estable, anterior a la 9.0; H1-06 confirma que sirve con `mongodb-spring-session`.
- **Alternativas:** PostgreSQL 19 y MongoDB 9, más nuevas y sin nada que H1 necesite.

## R2. Puertos propios
- **Decisión:** PostgreSQL en 15432, Keycloak en 18080 y MongoDB en 27117. Se pueden cambiar en `.env`.
- **Por qué:** en el equipo de la persona ya hay programas escuchando en 5432 y 27017. Con los puertos habituales, el primer inicio fallaría (H1-01-E4).

## R3. Solo desde el propio equipo
- **Decisión:** cada puerto se publica en `127.0.0.1`. WSL2 lo reenvía a `127.0.0.1` de Windows (`localhostForwarding`).
- **Comprobado:** responden en `127.0.0.1` y no en la dirección de red del equipo.

## R4. Archivos sin montar carpetas
- **Decisión:** los dos scripts de inicio (PostgreSQL y MongoDB) van dentro de `compose.yml` con `configs.content`. Compose los copia al contenedor, así que funciona con el Docker remoto.
- **Alternativa:** construir imágenes propias. Más piezas para el mismo resultado.

## R5. Contraseñas
- **Decisión:** seis valores aleatorios de 32 caracteres (letras y números, generador criptográfico) en `infra/compose/.env`, que git ya ignora. Solo la persona de Windows puede leer el archivo. Llegan a los servicios como variables de entorno.
- **Worktrees:** el entorno es uno por equipo. El script guarda y busca el archivo en la carpeta principal del repositorio (`git rev-parse --git-common-dir`), no en cada worktree.
- **Falta el archivo y hay volúmenes:** se detiene sin crear ni borrar nada (H1-01-E9).
- **Límite:** quien controla Docker puede ver las variables con `docker inspect`. Esa persona ya controla el equipo.

## R6. Bases separadas
- **Decisión:** roles y bases `techstore` y `keycloak`, y `REVOKE ALL … FROM PUBLIC` en ambas y en `postgres`. Sin ese paso, cualquier rol puede conectarse a cualquier base. En MongoDB, el usuario `techstore` solo tiene `readWrite` en su base.

## R7. Iniciar sin dejar nada a medias
- **Decisión:** en orden: Docker responde, contraseñas, puertos libres (salvo que ya los use este entorno), descarga y `up --wait` con 5 min de máximo. Los cuatro primeros fallan antes de crear contenedores.
- **Docker apagado:** el script lo dice y da el comando de `tools/docker-wsl`; no lo enciende por su cuenta.
- **Un servicio no queda sano:** nombra el servicio, da el comando para ver sus registros y lo deja para revisarlo. Termina con error.
- **Salud:** PostgreSQL por TCP, porque durante la preparación solo atiende por socket; MongoDB con el usuario del ERP; Keycloak con `/health/ready` desde `bash`, porque su imagen no trae `curl`.

## R8. Prueba del diseño (2026-12-08)
Entorno descartable en el equipo de la persona, ya borrado; quedan las imágenes descargadas.

| Qué | Resultado |
|---|---|
| Descarga y primer inicio | 70 s y 39 s |
| Bajar los contenedores e iniciar otra vez | 24 s |
| Usuario de una base en la otra | Rechazado en ambos sentidos |
| MongoDB sin credenciales | `Unauthorized` |
| Consola de Keycloak y administrador local | Responden desde Windows |
| Memoria | Keycloak 738 MiB, MongoDB 200 MiB, PostgreSQL 66 MiB |
