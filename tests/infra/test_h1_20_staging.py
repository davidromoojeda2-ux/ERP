"""H1-20: servicios de staging (specs/005-h1-esqueleto-andante, T081 a T083).

Levanta infra/dokploy/servicios.yml con un Traefik configurado como el de Dokploy más nuestros archivos.
No usa el VPS ni pide certificados.
"""
import http.client
import json
import os
import re
import secrets
import shutil
import ssl
import subprocess
import time
import urllib.parse

import pytest

from conftest import CORRIDA, RAIZ, borrar_proyecto, docker
from entorno_prueba import puerto_libre

DOKPLOY = RAIZ / "infra" / "dokploy"
KEYCLOAK = RAIZ / "infra" / "keycloak"
PROYECTO = f"{CORRIDA}-staging"
ETIQUETA = ("--label", f"com.docker.compose.project={PROYECTO}")
RED = f"{PROYECTO}-traefik"
IMAGEN = f"{PROYECTO}-keycloak:prueba"
# La versión que instala Dokploy v0.29.7
TRAEFIK = "traefik:v3.6.7"
WHOAMI = "traefik/whoami:v1.11.0"
ERP, LOGIN = "erp-staging.techstore.invalid", "login-staging.techstore.invalid"
INGRESO = "/realms/techstore/protocol/openid-connect/auth"
# Configuración que trae Dokploy; el emisor de certificados apunta a una dirección que no responde
TRAEFIK_DOKPLOY = """
providers:
  file:
    directory: /etc/dokploy/traefik/dynamic
    watch: true
entryPoints:
  web:
    address: ":80"
  websecure:
    address: ":443"
certificatesResolvers:
  letsencrypt:
    acme:
      email: prueba@techstore.invalid
      caServer: https://127.0.0.1:1/
      storage: /tmp/acme.json
      httpChallenge:
        entryPoint: web
"""


class Staging:
    def __init__(self, tmp):
        self.tmp = tmp
        self.https, self.http, self.admin = puerto_libre(), puerto_libre(), puerto_libre()
        self.claves = {
            "TECHSTORE_DOMINIO": "techstore.invalid",
            "TECHSTORE_KEYCLOAK_IMAGE": IMAGEN,
            "TECHSTORE_RED_TRAEFIK": RED,
            "TECHSTORE_KEYCLOAK_PORT": str(self.admin),
            **{k: secrets.token_hex(16) for k in (
                "TECHSTORE_PG_ADMIN_PASSWORD", "TECHSTORE_PG_ERP_PASSWORD", "TECHSTORE_PG_KEYCLOAK_PASSWORD",
                "TECHSTORE_MONGO_ADMIN_PASSWORD", "TECHSTORE_MONGO_ERP_PASSWORD", "TECHSTORE_KEYCLOAK_ADMIN_PASSWORD")},
            # Solo las usa crear-cuentas.ps1; en Dokploy van con el servidor (H1-21)
            "TECHSTORE_KEYCLOAK_ADMIN_SECRET": secrets.token_hex(24),
            "TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET": secrets.token_hex(24),
        }
        self.env = tmp / "staging.env"
        self.env.write_text("".join(f"{k}={v}\n" for k, v in self.claves.items()), encoding="ascii")
        self.cuentas = tmp / "cuentas.env"

    def compose(self, *args, **kw):
        return docker("compose", "--progress", "quiet", "-p", PROYECTO, "-f", str(DOKPLOY / "servicios.yml"),
                      "--env-file", str(self.env), *args, **kw)

    def pedir(self, host, ruta, metodo="GET", cuerpo=None, cabeceras=None, tls=True):
        if tls:
            # Certificado de prueba de Traefik
            c = http.client.HTTPSConnection("127.0.0.1", self.https, timeout=60, context=ssl._create_unverified_context())
        else:
            c = http.client.HTTPConnection("127.0.0.1", self.http, timeout=30)
        try:
            c.request(metodo, ruta, cuerpo, {"Host": host, **(cabeceras or {})})
            r = c.getresponse()
            return r.status, r.headers, r.read().decode("utf-8", "replace")
        finally:
            c.close()

    def registro(self, contenedor):
        return docker("logs", contenedor, check=False)


@pytest.fixture(scope="module")
def staging(tmp_path_factory):
    s = Staging(tmp_path_factory.mktemp("staging"))
    borrar_proyecto(PROYECTO)
    docker("build", "-t", IMAGEN, str(KEYCLOAK))
    docker("network", "create", *ETIQUETA, RED)
    try:
        for nombre in ("techstore-backend", "techstore-web"):
            docker("run", "-d", *ETIQUETA, "--network", RED, "--network-alias", nombre, "-e", "WHOAMI_PORT_NUMBER=8080",
                   "-e", f"WHOAMI_NAME={nombre}", WHOAMI)
        s.compose("up", "-d", "--wait", "--wait-timeout", "240")
        etc = s.tmp / "etc"
        shutil.copytree(DOKPLOY / "traefik" / "dynamic", etc / "dokploy" / "traefik" / "dynamic")
        (etc / "traefik").mkdir()
        (etc / "traefik" / "traefik.yml").write_text(
            TRAEFIK_DOKPLOY + (DOKPLOY / "traefik" / "estatico.yml").read_text(encoding="utf-8"), encoding="utf-8")
        s.traefik = docker("create", *ETIQUETA, "--network", RED, "-p", f"127.0.0.1:{s.https}:443", "-p", f"127.0.0.1:{s.http}:80", TRAEFIK)
        docker("cp", f"{etc}/.", f"{s.traefik}:/etc")
        docker("start", s.traefik)
        for _ in range(60):
            try:
                if s.pedir(ERP, "/")[0] == 200:
                    break
            except OSError:
                pass
            time.sleep(2)
        else:
            raise AssertionError(s.registro(s.traefik)[-4000:])
        yield s
    finally:
        borrar_proyecto(PROYECTO)
        docker("rmi", "-f", IMAGEN, check=False)


def crear_cuentas(s, *extra, cuentas=None):
    r = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(KEYCLOAK / "crear-cuentas.ps1"),
         "-ArchivoClaves", str(s.env), "-ArchivoCuentas", str(cuentas or s.cuentas), *extra],
        stdin=subprocess.DEVNULL, capture_output=True, text=True, encoding="cp850", errors="replace", timeout=180)
    return r.returncode, r.stdout + r.stderr


@pytest.fixture(scope="module")
def con_cuentas(staging):
    if os.name != "nt":
        pytest.skip("crear-cuentas.ps1 corre en Windows")
    codigo, salida = crear_cuentas(staging, "-UrlWeb", f"https://{ERP}")
    assert codigo == 0, salida
    return staging


def visitas(s):
    return [json.loads(x) for x in s.registro(s.traefik).splitlines() if x.startswith("{") and "DownstreamStatus" in x]


def ruta_de_ingreso(web=f"https://{ERP}"):
    return INGRESO + "?" + urllib.parse.urlencode({
        "client_id": "techstore-web", "response_type": "code", "scope": "openid", "state": "estado-de-prueba",
        "redirect_uri": f"{web}/login/oauth2/code/keycloak", "code_challenge_method": "S256", "code_challenge": "a" * 43})


# T081: servicios

def test_H1_20_solo_keycloak_publica_un_puerto_y_es_local(staging):
    config = json.loads(staging.compose("config", "--format", "json"))
    puertos = {n: s.get("ports", []) for n, s in config["services"].items()}
    assert [n for n, p in puertos.items() if p] == ["techstore-keycloak"]
    assert {p["host_ip"] for p in puertos["techstore-keycloak"]} == {"127.0.0.1"}
    assert all(s.get("mem_limit") for s in config["services"].values())


def test_H1_20_las_bases_no_estan_en_la_red_de_traefik(staging):
    en_red = docker("network", "inspect", RED, "--format", "{{range .Containers}}{{.Name}} {{end}}")
    assert "keycloak" in en_red
    assert "postgres" not in en_red and "mongo" not in en_red


def test_H1_20_sin_una_clave_no_arranca(staging):
    incompleto = staging.tmp / "incompleto.env"
    incompleto.write_text("TECHSTORE_DOMINIO=techstore.invalid\n", encoding="ascii")
    salida = docker("compose", "-f", str(DOKPLOY / "servicios.yml"), "--env-file", str(incompleto), "config", "-q", check=False)
    assert "TECHSTORE_" in salida and "required" in salida


def test_H1_20_la_pagina_de_ingreso_es_la_nuestra(con_cuentas):
    codigo, _, pagina = con_cuentas.pedir(LOGIN, ruta_de_ingreso())
    assert codigo == 200, pagina[:500]
    estilos = re.findall(r'href="([^"]+ingreso\.css[^"]*)"', pagina)
    assert estilos, "Keycloak muestra su propia página"
    ruta = urllib.parse.urlsplit(estilos[0]).path
    assert con_cuentas.pedir(LOGIN, ruta)[0] == 200


def test_H1_20_el_ingreso_solo_vuelve_a_la_web_de_staging(con_cuentas):
    assert con_cuentas.pedir(LOGIN, ruta_de_ingreso("http://localhost:4200"))[0] == 400


def test_H1_20_no_mezcla_las_claves_locales_con_las_de_staging():
    r = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(KEYCLOAK / "crear-cuentas.ps1"), "-UrlWeb", f"https://{ERP}"],
        stdin=subprocess.DEVNULL, capture_output=True, text=True, encoding="cp850", errors="replace", timeout=60) if os.name == "nt" else pytest.skip("Windows")
    assert r.returncode == 1 and "ArchivoClaves" in r.stdout


# T082: rutas, HTTPS y límite

@pytest.mark.parametrize("ruta, destino", [
    ("/", "techstore-web"), ("/ingreso", "techstore-web"), ("/apis", "techstore-web"),
    ("/api/me", "techstore-backend"), ("/mobile/me", "techstore-backend"),
    ("/oauth2/authorization/keycloak", "techstore-backend"), ("/login/oauth2/code/keycloak", "techstore-backend"),
])
def test_H1_20_cada_ruta_llega_a_su_servicio(staging, ruta, destino):
    codigo, cabeceras, cuerpo = staging.pedir(ERP, ruta)
    assert codigo == 200 and f"Name: {destino}" in cuerpo
    assert "max-age=" in cabeceras["Strict-Transport-Security"]


def test_H1_20_health_del_servidor_no_se_publica(staging):
    staging.pedir(ERP, "/health")
    time.sleep(1)
    assert visitas(staging)[-1]["RouterName"].startswith("techstore-web")


def test_H1_20_http_pasa_a_https(staging):
    for host in (ERP, LOGIN):
        codigo, cabeceras, _ = staging.pedir(host, "/ingreso", tls=False)
        assert codigo in (301, 308) and cabeceras["Location"].startswith(f"https://{host}")


@pytest.mark.parametrize("ruta", ["/", "/admin/", "/admin/master/console/", "/realms/master/protocol/openid-connect/token",
                                  "/realms/master/.well-known/openid-configuration", "/realms/techstore/../master",
                                  "/realms/techstore/clients-registrations/default", "/metrics", "/health"])
def test_H1_20_la_administracion_no_se_publica(staging, ruta):
    assert staging.pedir(LOGIN, ruta)[0] == 404


def test_H1_20_la_administracion_responde_por_el_puerto_local(staging):
    c = http.client.HTTPConnection("127.0.0.1", staging.admin, timeout=30)
    c.request("GET", "/admin/master/console/")
    assert c.getresponse().status == 200


# T083: registros sin datos personales. Antes de la ráfaga, que deja sin cupo a esta máquina

def test_H1_20_traefik_registra_la_visita_sin_parametros_ni_cabeceras(staging):
    marca = f"codigo{secrets.token_hex(6)}"
    staging.pedir(ERP, f"/login/oauth2/code/keycloak?code={marca}", cabeceras={"Cookie": f"s={marca}", "Authorization": f"Bearer {marca}", "Referer": f"https://x.invalid/{marca}"})
    time.sleep(1)
    ultima = visitas(staging)[-1]
    assert ultima["RouterName"].startswith("techstore-ingreso") and ultima["DownstreamStatus"] == 200 and "Duration" in ultima
    registro = staging.registro(staging.traefik)
    assert marca not in registro


def test_H1_20_keycloak_no_escribe_quien_fallo(con_cuentas):
    usuario = f"persona{secrets.token_hex(4)}"
    codigo, cabeceras, pagina = con_cuentas.pedir(LOGIN, ruta_de_ingreso())
    accion = urllib.parse.urlsplit(re.search(r'action="([^"]+)"', pagina)[1].replace("&amp;", "&"))
    galletas = "; ".join(x.split(";")[0] for x in cabeceras.get_all("Set-Cookie"))
    codigo, _, pagina = con_cuentas.pedir(LOGIN, f"{accion.path}?{accion.query}", "POST", urllib.parse.urlencode({"username": usuario, "password": usuario}),
                                          {"Content-Type": "application/x-www-form-urlencoded", "Cookie": galletas})
    assert codigo == 200 and "input-error" in pagina
    registro = con_cuentas.registro(f"{PROYECTO}-techstore-keycloak-1")
    assert usuario not in registro and "LOGIN_ERROR" not in registro


# Al final: deja sin cupo de ingreso a esta máquina

def test_H1_20_el_limite_corta_una_rafaga_de_ingresos_y_no_el_resto(staging):
    codigos = [staging.pedir(ERP, "/oauth2/authorization/keycloak")[0] for _ in range(60)]
    # Repone un ingreso por segundo: algún pedido suelto pasa después del tope
    assert codigos[0] == 200 and codigos.count(429) >= 10, codigos
    assert staging.pedir(ERP, "/api/me")[0] == 200
