"""H1-01: entorno local con PostgreSQL, Keycloak y MongoDB (specs/006-h1-01-entorno-local).

Las pruebas comparten un entorno y van en orden: primero lo que lo usa, al final lo que lo borra.
"""
import json
import re
import socket
import subprocess
import urllib.parse
import urllib.request

import psycopg
import pymongo
import pytest
from pymongo.errors import OperationFailure

from conftest import COMPOSE, RAIZ, del_proyecto, docker

SERVICIOS = ("postgres", "keycloak", "mongo")
DEL_SERVIDOR = ("TECHSTORE_KEYCLOAK_ADMIN_SECRET", "TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET", "TECHSTORE_AUDIT_KEY",
                "TECHSTORE_DEVICE_CODE_KEY")


def git(*args):
    return subprocess.run(["git", "-C", str(RAIZ), *args], capture_output=True, text=True, encoding="utf-8")


@pytest.fixture
def iniciado(entorno):
    codigo, salida = entorno("iniciar")
    assert codigo == 0, salida
    return entorno


def pedir(url, token=None, datos=None, forma=False):
    cuerpo = None if datos is None else (urllib.parse.urlencode(datos) if forma else json.dumps(datos)).encode()
    req = urllib.request.Request(url, data=cuerpo)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    if datos is not None and not forma:
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=30) as r:
        texto = r.read().decode()
    return json.loads(texto) if texto.startswith(("{", "[")) else texto


def token_admin(e):
    return pedir(f"http://localhost:{e.keycloak}/realms/master/protocol/openid-connect/token", forma=True, datos={
        "grant_type": "password", "client_id": "admin-cli", "username": "admin",
        "password": e.valores()["TECHSTORE_KEYCLOAK_ADMIN_PASSWORD"]})["access_token"]


def usuarios(e):
    return {u["username"] for u in pedir(f"http://localhost:{e.keycloak}/admin/realms/master/users", token_admin(e))}


def crear_usuario(e, nombre):
    pedir(f"http://localhost:{e.keycloak}/admin/realms/master/users", token_admin(e), {"username": nombre})


def conectar_pg(e, usuario, base):
    clave = {"techstore": "ERP", "keycloak": "KEYCLOAK"}[usuario]
    return psycopg.connect(host="127.0.0.1", port=e.pg, user=usuario, dbname=base, connect_timeout=10,
                           password=e.valores()[f"TECHSTORE_PG_{clave}_PASSWORD"])


# ---------- US1: iniciar ----------

def test_H1_01_E1_tres_servicios_sanos(entorno):
    codigo, salida = entorno("iniciar")
    assert codigo == 0, salida
    for s in SERVICIOS:
        assert f"{s}: sano" in salida
        imagen = docker("inspect", "-f", "{{.Config.Image}}", entorno.contenedor(s))
        assert re.search(r":\d+\.\d+", imagen), f"versión sin fijar: {imagen}"
    codigo, salida = entorno("estado")
    assert codigo == 0 and all(f"{s}: sano" in salida for s in SERVICIOS), salida


def test_H1_01_E2_consola_y_administrador_de_keycloak(iniciado):
    assert "<html" in pedir(f"http://localhost:{iniciado.keycloak}/admin/master/console/").lower()
    assert "admin" in usuarios(iniciado)


def test_H1_01_E3_iniciar_otra_vez_no_duplica_ni_pierde(iniciado):
    crear_usuario(iniciado, "prueba-e3")
    antes = del_proyecto(iniciado.proyecto)
    codigo, salida = iniciado("iniciar")
    assert codigo == 0 and all(f"{s}: sano" in salida for s in SERVICIOS), salida
    assert del_proyecto(iniciado.proyecto) == antes
    assert len(antes[0]) == 3
    assert "prueba-e3" in usuarios(iniciado)


def test_H1_01_E4_docker_apagado(otro):
    for accion in ("iniciar", "estado", "detener", "borrar-datos"):
        codigo, salida = otro(accion, DOCKER_HOST="tcp://127.0.0.1:1")
        assert codigo == 1 and "Docker esta apagado" in salida and "docker-wsl.ps1 iniciar" in salida, salida
    assert not otro.claves.exists()


@pytest.mark.parametrize("servicio,atributo,variable", [
    ("postgres", "pg", "TECHSTORE_PG_PORT"), ("keycloak", "keycloak", "TECHSTORE_KEYCLOAK_PORT"),
    ("mongo", "mongo", "TECHSTORE_MONGO_PORT")])
@pytest.mark.parametrize("direccion", ["127.0.0.1", "0.0.0.0"])
def test_H1_01_E4_puerto_ocupado(otro, servicio, atributo, variable, direccion):
    with socket.socket() as ocupado:
        ocupado.bind((direccion, 0))
        ocupado.listen()
        puerto = ocupado.getsockname()[1]
        setattr(otro, atributo, puerto)
        codigo, salida = otro("iniciar")
    assert codigo == 1 and f"El puerto {puerto} de {servicio} lo usa python" in salida and variable in salida, salida
    assert del_proyecto(otro.proyecto) == ([], [])


def test_H1_01_E4_sin_descarga(otro, tmp_path):
    copia = tmp_path / "compose.yml"
    texto = (COMPOSE / "compose.yml").read_text(encoding="utf-8")
    copia.write_text(re.sub(r"image: mongo:\S+", "image: localhost:1/no-existe:1.0", texto), encoding="utf-8")
    codigo, salida = otro("iniciar", "-ArchivoCompose", str(copia))
    assert codigo == 1 and "No se pudo descargar mongo" in salida, salida
    assert del_proyecto(otro.proyecto) == ([], [])


def test_H1_01_E4_servicio_no_sano(otro, tmp_path):
    copia = tmp_path / "compose.yml"
    texto = (COMPOSE / "compose.yml").read_text(encoding="utf-8")
    roto, n = re.subn(r"(mongosh [^\n]*\n\s+interval: )\S+(\n\s+retries: )\d+", r"\g<1>1s\g<2>1", texto)
    assert n == 1
    copia.write_text(roto.replace("mongosh --quiet --host", "false && mongosh --quiet --host"), encoding="utf-8")
    codigo, salida = otro("iniciar", "-ArchivoCompose", str(copia))
    assert codigo == 1 and "mongo no respondio a tiempo" in salida, salida
    assert f"docker logs {otro.contenedor('mongo')}" in salida
    assert otro("estado")[0] == 1


# ---------- US2: bases separadas y protegidas ----------

@pytest.mark.parametrize("usuario,ajena", [("keycloak", "techstore"), ("techstore", "keycloak"),
                                           ("techstore", "postgres"), ("keycloak", "postgres")])
def test_H1_01_E5_cada_usuario_solo_en_su_base(iniciado, usuario, ajena):
    with conectar_pg(iniciado, usuario, usuario) as c:
        assert c.execute("select current_database()").fetchone() == (usuario,)
    with pytest.raises(psycopg.OperationalError, match="permission denied"):
        conectar_pg(iniciado, usuario, ajena)


def test_H1_01_E5_base_del_erp_sin_tablas(iniciado):
    with conectar_pg(iniciado, "techstore", "techstore") as c:
        consulta = "select count(*) from pg_tables where schemaname not in ('pg_catalog', 'information_schema')"
        assert c.execute(consulta).fetchone() == (0,)


def test_H1_01_E6_mongo_exige_credenciales(iniciado):
    directo = {"host": "127.0.0.1", "port": iniciado.mongo, "serverSelectionTimeoutMS": 10000}
    with pymongo.MongoClient(**directo) as anonimo, pytest.raises(OperationFailure):
        anonimo.techstore.sesiones.find_one()
    with pymongo.MongoClient(**directo, username="techstore", authSource="techstore",
                             password=iniciado.valores()["TECHSTORE_MONGO_ERP_PASSWORD"]) as erp:
        assert erp.techstore.sesiones.find_one() is None
        with pytest.raises(OperationFailure):
            erp.otra.datos.find_one()


def test_H1_01_E7_ninguna_contrasena_en_git_ni_en_pantalla(entorno):
    antes = git("status", "--porcelain", "-uall").stdout
    salidas = [entorno(a)[1] for a in ("iniciar", "iniciar", "iniciar", "estado")]
    assert git("status", "--porcelain", "-uall").stdout == antes
    for archivo in (entorno.claves, COMPOSE / ".env"):
        assert git("check-ignore", str(archivo)).returncode == 0
    contrasenas = entorno.contrasenas()
    assert len(set(contrasenas.values())) == 6 and all(len(v) == 32 for v in contrasenas.values())
    del_servidor = {k: entorno.valores()[k] for k in DEL_SERVIDOR}
    assert len(set(del_servidor.values())) == 4 and all(len(v) == 48 for v in del_servidor.values())
    contrasenas |= del_servidor
    salidas += [docker("logs", entorno.contenedor(s), check=False) for s in SERVICIOS]
    visibles = [k for k, v in contrasenas.items() if any(v in s for s in salidas)]
    assert not visibles, f"contraseñas visibles: {visibles}"
    plantilla = (COMPOSE / ".env.example").read_text(encoding="utf-8")
    assert not re.search(r"_(PASSWORD|SECRET|KEY)=\S", plantilla)
    assert set(re.findall(r"^(\w+)=", plantilla, re.M)) == set(entorno.valores())


def test_H1_01_E7_archivo_legible_solo_por_la_persona(iniciado):
    reglas = subprocess.run(["icacls", str(iniciado.claves)], capture_output=True, text=True, encoding="cp850").stdout
    assert reglas.count(":(") == 1, reglas


def test_CU_19_iniciar_agrega_las_claves_que_faltan_sin_tocar_lo_demas(iniciado):
    antes = iniciado.valores()
    guardado = iniciado.claves.read_text(encoding="ascii")
    viejo = "".join(x for x in guardado.splitlines(keepends=True) if not x.startswith(DEL_SERVIDOR))
    # Sin salto final, como puede quedar al editarlo a mano
    iniciado.claves.write_text(viejo.rstrip("\r\n"), encoding="ascii")
    codigo, salida = iniciado("iniciar")
    assert codigo == 0, salida
    nuevos = iniciado.valores()
    assert {k: v for k, v in nuevos.items() if k not in DEL_SERVIDOR} == {
        k: v for k, v in antes.items() if k not in DEL_SERVIDOR}
    assert all(len(nuevos[k]) == 48 and nuevos[k] not in salida for k in DEL_SERVIDOR)
    codigo, salida = iniciado("iniciar")
    assert codigo == 0 and iniciado.valores() == nuevos, salida
    test_H1_01_E7_archivo_legible_solo_por_la_persona(iniciado)


def test_H1_01_E8_puertos_cerrados_a_la_red(iniciado):
    direcciones = {x[4][0] for x in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)} - {"127.0.0.1"}
    assert direcciones, "el equipo no tiene dirección de red; conéctalo para probar E8"
    for puerto in (iniciado.pg, iniciado.keycloak, iniciado.mongo):
        socket.create_connection(("127.0.0.1", puerto), 5).close()
        for ip in direcciones:
            with pytest.raises(OSError):
                socket.create_connection((ip, puerto), 3).close()


# ---------- US3: detener, conservar y borrar ----------

def test_H1_01_E10_detener_conserva_los_datos(iniciado):
    crear_usuario(iniciado, "prueba-e10")
    assert iniciado("detener")[0] == 0
    codigo, salida = iniciado("estado")
    assert codigo == 1 and all(f"{s}: detenido" in salida for s in SERVICIOS), salida
    assert iniciado("detener")[0] == 0
    codigo, salida = iniciado("iniciar")
    assert codigo == 0, salida
    assert "prueba-e10" in usuarios(iniciado)


@pytest.mark.parametrize("respuesta", ["", "\n", "no\n", "si\n"])
def test_H1_01_E11_sin_confirmar_no_borra(iniciado, respuesta):
    antes = del_proyecto(iniciado.proyecto)
    codigo, salida = iniciado("borrar-datos", entrada=respuesta)
    assert codigo == 1 and "No se borro nada" in salida, salida
    assert del_proyecto(iniciado.proyecto) == antes and iniciado.claves.exists()


def test_H1_01_E9_faltan_las_contrasenas(iniciado):
    guardado = iniciado.claves.read_bytes()
    antes = del_proyecto(iniciado.proyecto)
    for contenido in (None, b"TECHSTORE_PG_PORT=15432\r\n"):
        iniciado.claves.unlink()
        if contenido:
            iniciado.claves.write_bytes(contenido)
        codigo, salida = iniciado("iniciar")
        assert codigo == 1 and "Restauralo" in salida and "borrar-datos" in salida, salida
        assert (iniciado.claves.read_bytes() if iniciado.claves.exists() else None) == contenido
        assert del_proyecto(iniciado.proyecto) == antes
        iniciado.claves.write_bytes(guardado)
    assert iniciado("iniciar")[0] == 0


@pytest.mark.parametrize("detenido", [False, True])
def test_H1_01_E12_borra_solo_este_entorno(iniciado, detenido):
    viejas = set(iniciado.contrasenas().values())
    ajeno = f"{iniciado.proyecto}-ajeno"
    etiqueta = f"com.docker.compose.project={ajeno}"
    docker("volume", "create", "--label", etiqueta, ajeno)
    docker("create", "--name", ajeno, "--label", etiqueta, "-v", f"{ajeno}:/datos", "postgres:18.7-alpine")
    try:
        if detenido:
            iniciado("detener")
        codigo, salida = iniciado("borrar-datos", entrada="borrar\n")
        assert codigo == 0, salida
        assert del_proyecto(iniciado.proyecto) == ([], []) and not iniciado.claves.exists()
        docker("inspect", ajeno)
        docker("volume", "inspect", ajeno)
    finally:
        docker("rm", "-f", "-v", ajeno)
        docker("volume", "rm", ajeno)
    codigo, salida = iniciado("iniciar")
    assert codigo == 0, salida
    assert not viejas & set(iniciado.contrasenas().values())
    assert usuarios(iniciado) == {"admin"}


# ---------- US4: guía ----------

def test_H1_01_E13_la_guia_funciona_en_orden(entorno):
    guia = (COMPOSE / "README.md").read_text(encoding="utf-8")
    bloques = re.findall(r"```powershell\n(.*?)\n```", guia, re.S)
    assert "infra/docker-wsl/docker-wsl.ps1 iniciar" in bloques[0]
    acciones = [m.group(1) for b in bloques if (m := re.search(r"infra/compose/entorno\.ps1 (\S+)", b))]
    assert acciones == ["iniciar", "estado", "detener", "borrar-datos"]
    entorno.limpiar()
    for accion in acciones:
        codigo, salida = entorno(accion, entrada="borrar\n")
        assert codigo == 0, salida


def test_H1_01_E14_cada_error_esta_en_la_guia():
    guia = (COMPOSE / "README.md").read_text(encoding="utf-8")
    script = (COMPOSE / "entorno.ps1").read_text(encoding="utf-8")
    for mensaje in ("Docker esta apagado", "El puerto", "Hay datos, pero falta", "No se pudo descargar", "no respondio a tiempo"):
        assert mensaje in script, mensaje
        assert mensaje in guia, mensaje
