"""H1-07: desactivar una cuenta la corta en el ERP y en Keycloak (specs/005, H1-E20, research R3)."""
import json
import os
import subprocess
import urllib.request

import pytest

from conftest import RAIZ, escribir
from entorno_prueba import CONEXION, docker
from test_h1_keycloak import APP, canjear, clave_admin, direccion, escuchar_vuelta, ingresar, pedir, sub, usuarios

COMANDO = RAIZ / "tools" / "usuarios" / "desactivar-usuario.ps1"


def desactivar(k, usuario, *extra, entorno="local"):
    r = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(COMANDO), "-Usuario", usuario,
         "-Entorno", entorno, *extra],
        env={**CONEXION, **os.environ}, stdin=subprocess.DEVNULL, capture_output=True, text=True, encoding="cp850",
        errors="replace", timeout=120)
    return r.returncode, r.stdout + r.stderr


def de_prueba(k):
    """El entorno de esta corrida en lugar del de la persona."""
    return "-ArchivoClaves", str(k.entorno.claves), "-Contenedor", k.entorno.contenedor("postgres")


def como_staging(k, tmp_path):
    """Lo que pide staging, pero contra el entorno de esta corrida."""
    claves = tmp_path / "staging.env"
    claves.write_text(f"TECHSTORE_KEYCLOAK_URL={k.url}\n"
                      f"TECHSTORE_KEYCLOAK_ADMIN_PASSWORD={k.entorno.valores()['TECHSTORE_KEYCLOAK_ADMIN_PASSWORD']}\n",
                      encoding="ascii")
    return ("-ArchivoClaves", str(claves), "-Contenedor", k.entorno.contenedor("postgres"),
            "-ServidorDocker", os.environ.get("DOCKER_HOST", CONEXION["DOCKER_HOST"]))


def sql(k, consulta):
    return docker("exec", k.entorno.contenedor("postgres"), "psql", "-h", "127.0.0.1", "-U", "techstore", "-d",
                  "techstore", "-qtA", "-c", consulta)


def estados(k):
    return sql(k, "select keycloak_sub, status, version from identity.app_user order by 1"), usuarios(k)


def sesiones(k, usuario):
    _, abiertas = pedir(f"{k.url}/admin/realms/techstore/users/{usuarios(k)[usuario][0]}/sessions", token=clave_admin(k))
    return len(abiertas)


def mis_datos(servidor, token):
    return pedir(f"http://localhost:{servidor.puerto}/mobile/me", token=token)


@pytest.fixture
def cuentas(keycloak, servidor):
    """Deja las cuentas como estaban: otras pruebas las usan."""
    yield keycloak
    sql(keycloak, "update identity.app_user set status = 'ACTIVO', version = 0 "
                  f"where status = 'INACTIVO' and keycloak_sub <> '{sub('204')}'")
    codigo, salida = keycloak.crear_cuentas("-Recrear")
    assert codigo == 0, salida


@pytest.mark.parametrize("entorno", ["local", "staging"])
def test_H1_E20_desactivar_corta_la_sesion_abierta_y_el_ingreso(cuentas, servidor, pagina, tmp_path, entorno):
    extra = de_prueba(cuentas) if entorno == "local" else como_staging(cuentas, tmp_path)
    rocio = ingresar(cuentas, pagina, APP, "rocio")
    estado, datos = mis_datos(servidor, rocio["access_token"])
    assert (estado, datos["displayName"]) == (200, "Rocío Salinas")
    antes = usuarios(cuentas)
    assert sesiones(cuentas, "rocio") > 0

    codigo, salida = desactivar(cuentas, "rocio", *extra, entorno=entorno)
    assert codigo == 0, salida
    assert not any(v in salida for v in cuentas.entorno.contrasenas().values())

    estado, error = mis_datos(servidor, rocio["access_token"])
    assert (estado, error["code"]) == (403, "NO_ACCESS")
    estado, error = canjear(cuentas, APP, grant_type="refresh_token", refresh_token=rocio["refresh_token"])
    assert (estado, error["error"]) == (400, "invalid_grant")
    assert usuarios(cuentas) == {**antes, "rocio": (sub("203"), False)}
    # Una cuenta deshabilitada ya no renueva: solo esto nota una sesión que reviviría al habilitarla
    assert sesiones(cuentas, "rocio") == 0

    vueltas = escuchar_vuelta(pagina, APP)
    pagina.goto(direccion(cuentas, APP))
    escribir(pagina, "rocio", cuentas.clave("rocio"))
    pagina.wait_for_load_state("networkidle")
    assert pagina.locator("#kc-login").count() == 1 and not vueltas

    # Repetirlo no cambia nada
    despues = estados(cuentas)
    codigo, salida = desactivar(cuentas, "rocio", *extra, entorno=entorno)
    assert codigo == 0, salida
    assert estados(cuentas) == despues


@pytest.mark.parametrize("entorno", ["prod", "produccion", "Produccion", ""])
def test_rechaza_otro_entorno(cuentas, tmp_path, entorno):
    antes = estados(cuentas)
    codigo, salida = desactivar(cuentas, "rocio", *como_staging(cuentas, tmp_path), entorno=entorno)
    assert codigo != 0 and "local o staging" in salida
    assert estados(cuentas) == antes


def test_staging_pide_sus_datos(cuentas):
    """Sin ellos usaría el entorno local de la persona."""
    codigo, salida = desactivar(cuentas, "rocio", *de_prueba(cuentas), entorno="staging")
    assert codigo != 0 and "-ServidorDocker" in salida


def test_staging_exige_https(cuentas, tmp_path):
    """La clave del administrador no puede viajar sin cifrar."""
    claves = tmp_path / "sin-cifrar.env"
    claves.write_text("TECHSTORE_KEYCLOAK_URL=http://keycloak.invalid\nTECHSTORE_KEYCLOAK_ADMIN_PASSWORD=relleno\n",
                      encoding="ascii")
    _, _, *resto = como_staging(cuentas, tmp_path)
    codigo, salida = desactivar(cuentas, "rocio", "-ArchivoClaves", str(claves), *resto, entorno="staging")
    assert codigo != 0 and "https://" in salida


def test_no_deja_la_consola_apuntando_a_staging(cuentas, tmp_path):
    """Llamado desde una consola abierta, sus siguientes docker irían al servidor de staging."""
    extra = " ".join(a if a.startswith("-") else f"'{a}'" for a in como_staging(cuentas, tmp_path))
    consola = {**CONEXION, **os.environ, "DOCKER_HOST": "tcp://antes:1"}
    consola.pop("DOCKER_TLS_VERIFY", None)
    r = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command",
         f"& '{COMANDO}' -Usuario solo-keycloak -Entorno staging {extra}; "
         "Write-Output \"DESPUES=$env:DOCKER_HOST,$env:DOCKER_TLS_VERIFY.\""],
        env=consola, stdin=subprocess.DEVNULL, capture_output=True, text=True, encoding="cp850", errors="replace",
        timeout=120)
    # Llegó a la base de datos y la consola quedó como estaba
    assert "no esta en el ERP" in r.stdout and "DESPUES=tcp://antes:1,." in r.stdout, r.stdout + r.stderr


@pytest.mark.parametrize("usuario, motivo", [("nadie", "No existe"), ("solo-keycloak", "no esta en el ERP")])
def test_sin_cuenta_en_ambos_lados_no_cambia_nada(cuentas, usuario, motivo):
    antes = estados(cuentas)
    codigo, salida = desactivar(cuentas, usuario, *de_prueba(cuentas))
    assert codigo != 0 and motivo in salida
    assert estados(cuentas) == antes


def test_solo_toca_cuentas_ficticias(cuentas):
    """Aunque alguien apunte a otro sitio, una persona de verdad no tiene un identificador de ejemplo."""
    crear = urllib.request.Request(
        f"{cuentas.url}/admin/realms/techstore/users", data=json.dumps({"username": "real", "enabled": True}).encode(),
        headers={"Authorization": f"Bearer {clave_admin(cuentas)}", "Content-Type": "application/json"})
    with urllib.request.urlopen(crear, timeout=30) as r:
        assert r.status == 201
    antes = estados(cuentas)

    codigo, salida = desactivar(cuentas, "real", *de_prueba(cuentas))

    assert codigo != 0 and "ficticias" in salida
    assert estados(cuentas) == antes
