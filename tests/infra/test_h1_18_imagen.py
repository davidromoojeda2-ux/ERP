"""H1-18: imagen del servidor, sin usuario root y con /health (specs/005-h1-esqueleto-andante, T074).

Usa el jar que ya construyó `mvn package`: la imagen lleva el mismo que pasó las pruebas.
"""
import json
import secrets
import time
import urllib.error
import urllib.request

import pytest

from conftest import CORRIDA, RAIZ, borrar_proyecto, docker

PROYECTO = f"{CORRIDA}-imagen"
IMAGEN = f"{PROYECTO}:prueba"
# Con esta etiqueta, una corrida interrumpida se limpia sola en la siguiente
ETIQUETA = ("--label", f"com.docker.compose.project={PROYECTO}")
# Lo mínimo con lo que debe funcionar: sin permisos del sistema y sin escribir fuera de /tmp
CERRADO = ("--read-only", "--tmpfs", "/tmp", "--cap-drop", "ALL", "--security-opt", "no-new-privileges")


@pytest.fixture(scope="module")
def imagen():
    docker("build", "-t", IMAGEN, str(RAIZ / "backend"))
    yield IMAGEN
    borrar_proyecto(PROYECTO)
    docker("rmi", "-f", IMAGEN)


@pytest.fixture(scope="module")
def servidor(imagen):
    clave = secrets.token_hex(16)
    docker("network", "create", *ETIQUETA, PROYECTO)
    docker("run", "-d", *ETIQUETA, "--network", PROYECTO, "--network-alias", "postgres", "-e", "POSTGRES_USER=techstore",
           "-e", f"POSTGRES_PASSWORD={clave}", "postgres:18.7-alpine")
    docker("run", "-d", *ETIQUETA, "--network", PROYECTO, "--network-alias", "mongo", "mongo:8.0.38")
    variables = {
        "SPRING_PROFILES_ACTIVE": "staging",
        "TECHSTORE_DB_URL": "jdbc:postgresql://postgres:5432/techstore",
        "TECHSTORE_DB_PASSWORD": clave,
        "TECHSTORE_MONGO_URI": "mongodb://mongo:27017/techstore",
        "TECHSTORE_WEB_URL": "https://erp.invalid",
        # Nadie atiende ahí: el servidor arranca sin consultar a Keycloak
        "TECHSTORE_KEYCLOAK_ISSUER": "https://login.invalid/realms/techstore",
        "TECHSTORE_WEB_CLIENT_SECRET": clave,
        "TECHSTORE_KEYCLOAK_ADMIN_SECRET": secrets.token_hex(32),
        "TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET": secrets.token_hex(32),
        "TECHSTORE_AUDIT_KEY": secrets.token_hex(32),
        "TECHSTORE_DEVICE_CODE_KEY": secrets.token_hex(32),
    }
    # Las bases todavía se preparan: Docker lo vuelve a iniciar si llega antes que ellas
    contenedor = docker("run", "-d", *ETIQUETA, "--network", PROYECTO, *CERRADO, "--restart", "on-failure:10",
                        "-p", "127.0.0.1::8080", *(x for k, v in variables.items() for x in ("-e", f"{k}={v}")), imagen)
    return contenedor


def responder(contenedor, ruta):
    direccion = docker("port", contenedor, "8080/tcp").splitlines()[0]
    try:
        with urllib.request.urlopen(f"http://{direccion}{ruta}", timeout=10) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def test_H1_18_no_usa_root(imagen):
    assert docker("run", "--rm", "--entrypoint", "id", imagen, "-u") != "0"
    # Con número, el servidor de staging puede exigir que no sea root sin abrir la imagen
    assert docker("image", "inspect", imagen, "--format", "{{.Config.User}}").split(":")[0].isdigit()


def test_H1_18_docker_sabe_que_esta_sano_y_solo_health_responde(servidor):
    for _ in range(90):
        estado = docker("inspect", servidor, "--format", "{{.State.Health.Status}}")
        if estado == "healthy":
            break
        time.sleep(2)
    assert estado == "healthy", docker("logs", "--tail", "40", servidor, check=False)
    codigo, cuerpo = responder(servidor, "/health")
    assert (codigo, json.loads(cuerpo)) == (200, {"status": "UP"})
    assert responder(servidor, "/no-prevista")[0] in (401, 403)


def test_H1_18_sin_perfil_no_arranca(imagen):
    salida = docker("run", "--rm", *ETIQUETA, *CERRADO, imagen, check=False)
    assert "solo arranca en local o staging" in salida
