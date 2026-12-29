"""H1-03: realm techstore, cuentas de ejemplo y cambio de persona (specs/005, research R5 y R6)."""
import base64
import hashlib
import json
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

import pytest

from conftest import KEYCLOAK, RAIZ, escribir, mensaje_de_rechazo

APP, WEB = "techstore-app", "techstore-web"
VUELTA = {APP: "com.techstore.app:/oauth2redirect", WEB: "http://localhost:4200/login/oauth2/code/keycloak"}
SALIDA = {APP: VUELTA[APP], WEB: "http://localhost:4200/ingreso"}
DOCE_HORAS = 12 * 3600
VERIFICADOR = "v" * 64
RETO = base64.urlsafe_b64encode(hashlib.sha256(VERIFICADOR.encode()).digest()).rstrip(b"=").decode()


def sub(final):
    return f"01940000-0000-7000-8000-000000000{final}"


def pedir(url, datos=None, token=None):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(datos).encode() if datos else None)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


def clave_admin(k):
    _, admin = pedir(f"{k.url}/realms/master/protocol/openid-connect/token", {
        "grant_type": "password", "client_id": "admin-cli", "username": "admin",
        "password": k.entorno.valores()["TECHSTORE_KEYCLOAK_ADMIN_PASSWORD"]})
    return admin["access_token"]


def usuarios(k):
    """Las cuentas del repositorio; las que otra prueba creó desde la pantalla no cuentan."""
    _, lista = pedir(f"{k.url}/admin/realms/techstore/users", token=clave_admin(k))
    return {u["username"]: (u["id"], u["enabled"]) for u in lista if u["id"].startswith(sub(""))}


def direccion(k, cliente, **cambios):
    datos = {"client_id": cliente, "redirect_uri": VUELTA[cliente], "response_type": "code", "scope": "openid",
             "prompt": "login", "code_challenge": RETO, "code_challenge_method": "S256", **cambios}
    datos = {c: v for c, v in datos.items() if v}
    return f"{k.url}/realms/techstore/protocol/openid-connect/auth?{urllib.parse.urlencode(datos)}"


def escuchar_vuelta(pagina, cliente):
    """Detiene el regreso de Keycloak al cliente y guarda lo que trae; nadie atiende esas direcciones."""
    vueltas = []

    def atender(ruta):
        respuesta = ruta.fetch(max_redirects=0)
        destino = respuesta.headers.get("location", "")
        if destino.startswith((VUELTA[cliente], SALIDA[cliente])):
            vueltas.append(dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(destino).query)))
            ruta.fulfill(body="ok")
        else:
            ruta.fulfill(response=respuesta)

    pagina.unroute_all()
    pagina.route("**/realms/techstore/**", atender)
    return vueltas


def esperar(pagina, vueltas):
    for _ in range(100):
        if vueltas:
            return vueltas.pop()
        pagina.wait_for_timeout(100)
    raise AssertionError(f"Keycloak no devolvió a la persona: {pagina.inner_text('body')}")


def canjear(k, cliente, **datos):
    if cliente == WEB:
        datos["client_secret"] = k.valores()["TECHSTORE_WEB_CLIENT_SECRET"]
    return pedir(f"{k.url}/realms/techstore/protocol/openid-connect/token", {"client_id": cliente, **datos})


def ingresar(k, pagina, cliente, usuario):
    vueltas = escuchar_vuelta(pagina, cliente)
    pagina.goto(direccion(k, cliente))
    escribir(pagina, usuario, k.clave(usuario))
    return tokens(k, cliente, esperar(pagina, vueltas))


def tokens(k, cliente, vuelta):
    estado, t = canjear(k, cliente, grant_type="authorization_code", code=vuelta["code"],
                        redirect_uri=VUELTA[cliente], code_verifier=VERIFICADOR)
    assert estado == 200, t
    return t


def leer(token):
    cuerpo = token.split(".")[1]
    return json.loads(base64.urlsafe_b64decode(cuerpo + "=" * (-len(cuerpo) % 4)))


# ---------- Realm y cuentas ----------

def test_FR_014_realm_sin_personas_ni_secretos():
    texto = (KEYCLOAK / "realm-techstore.json").read_text(encoding="utf-8")
    realm = json.loads(texto)
    # La única cuenta es la de servicio con que el servidor administra las demás (CU-19, research R11)
    assert [u["username"] for u in realm["users"]] == ["service-account-techstore-identity"]
    assert "credentials" not in realm["users"][0] and '"secret"' not in texto and "privateKey" not in texto


def test_cuentas_con_los_identificadores_de_data_model(keycloak):
    assert usuarios(keycloak) == {
        "ana": (sub("201"), True), "luis": (sub("202"), True), "rocio": (sub("203"), True),
        "pedro": (sub("204"), False), "solo-keycloak": (sub("205"), True),
        "elena": (sub("206"), True), "beatriz": (sub("207"), True)}


def test_FR_014_contrasenas_fuera_de_git(keycloak):
    secretos = keycloak.valores()
    assert len(secretos) == len(set(secretos.values())) == 9
    r = subprocess.run(["git", "-C", str(RAIZ), "check-ignore", "-q", str(keycloak.claves)])
    assert r.returncode == 0
    permisos = subprocess.run(["icacls", str(keycloak.claves)], capture_output=True, text=True, errors="replace").stdout
    assert permisos.count(":(") == 1, permisos


def test_repetir_no_cambia_nada_y_recrear_conserva_las_contrasenas(keycloak):
    antes = keycloak.valores(), usuarios(keycloak)
    for extra in ((), ("-Recrear",)):
        codigo, salida = keycloak.crear_cuentas(*extra)
        assert codigo == 0, salida
        assert (keycloak.valores(), usuarios(keycloak)) == antes
        assert not any(v in salida for v in antes[0].values())


# ---------- Tokens (ADR-004, precisión 5; research R6) ----------

def test_token_de_la_app(keycloak, pagina):
    t = ingresar(keycloak, pagina, APP, "ana")
    datos = leer(t["access_token"])
    assert datos["sub"] == sub("201")
    assert datos["aud"] == "techstore-mobile-api"
    assert datos["exp"] - datos["iat"] == 300
    assert DOCE_HORAS - 5 <= t["refresh_expires_in"] <= DOCE_HORAS
    # Keycloak solo autentica (ADR-014): ni roles ni datos personales
    assert not {"realm_access", "resource_access", "name", "preferred_username", "email"} & datos.keys()


def test_la_renovacion_de_la_app_es_rotativa(keycloak, pagina):
    viejo = ingresar(keycloak, pagina, APP, "ana")["refresh_token"]
    estado, nuevo = canjear(keycloak, APP, grant_type="refresh_token", refresh_token=viejo)
    assert estado == 200 and nuevo["refresh_token"] != viejo
    estado, error = canjear(keycloak, APP, grant_type="refresh_token", refresh_token=viejo)
    assert (estado, error["error"]) == (400, "invalid_grant")


def test_H1_E18_el_token_de_la_web_no_lleva_el_destinatario_de_la_app(keycloak, pagina):
    t = ingresar(keycloak, pagina, WEB, "ana")
    assert "techstore-mobile-api" not in json.dumps([leer(t["access_token"]), leer(t["id_token"])])


@pytest.mark.parametrize("cliente", [APP, WEB])
def test_ingresar_sin_pkce_se_rechaza(keycloak, pagina, cliente):
    vueltas = escuchar_vuelta(pagina, cliente)
    pagina.goto(direccion(keycloak, cliente, code_challenge=None, code_challenge_method=None))
    assert esperar(pagina, vueltas)["error"] == "invalid_request"


def test_la_web_necesita_su_secreto_y_nadie_ingresa_sin_la_pagina(keycloak):
    ruta = f"{keycloak.url}/realms/techstore/protocol/openid-connect/token"
    estado, _ = pedir(ruta, {"client_id": WEB, "grant_type": "authorization_code", "code": "x",
                             "redirect_uri": VUELTA[WEB]})
    assert estado == 401
    for cliente in (APP, WEB):
        estado, error = canjear(keycloak, cliente, grant_type="password", username="ana",
                                password=keycloak.clave("ana"))
        assert error["error"] == "unauthorized_client", (estado, error)
    # Cliente público que Keycloak crea solo en cada realm
    estado, error = canjear(keycloak, "admin-cli", grant_type="password", username="ana",
                            password=keycloak.clave("ana"))
    assert error["error"] in ("invalid_client", "unauthorized_client"), (estado, error)


# ---------- Página de ingreso ----------

def test_H1_E3_mismo_mensaje_para_usuario_o_contrasena_equivocados(keycloak, pagina):
    escuchar_vuelta(pagina, WEB)
    mensajes = []
    for usuario in ("nadie", "rocio"):
        pagina.goto(direccion(keycloak, WEB))
        assert pagina.get_attribute("html", "lang") == "es"
        assert pagina.locator("a[href*='registration'], a[href*='reset-credentials']").count() == 0
        mensajes.append(mensaje_de_rechazo(pagina, usuario))
    assert mensajes[0] and mensajes[0] == mensajes[1]


def test_RF_SEC_09_varios_intentos_fallidos_bloquean_la_cuenta(keycloak, pagina):
    vueltas = escuchar_vuelta(pagina, WEB)
    pagina.goto(direccion(keycloak, WEB))
    for intento in ["equivocada-123"] * 5 + [keycloak.clave("solo-keycloak")]:
        escribir(pagina, "solo-keycloak", intento)
        pagina.wait_for_timeout(500)
        pagina.wait_for_load_state("networkidle")
        # Desde el quinto, la página dice que espere (CU-19-E38)
        volver = pagina.get_by_role("link", name="Volver")
        if volver.count():
            volver.click()
            pagina.wait_for_selector("#username")
    assert pagina.locator("#kc-login").count() == 1 and not vueltas


def test_cambiar_la_contrasena_pide_la_actual(keycloak, pagina):
    """Nadie cambia la contraseña de Ana en un navegador donde ella dejó su sesión."""
    ingresar(keycloak, pagina, WEB, "ana")
    escuchar_vuelta(pagina, WEB)
    pagina.goto(direccion(keycloak, WEB, prompt=None, kc_action="UPDATE_PASSWORD"))
    assert pagina.locator("#password-new").count() == 0
    assert pagina.locator("#kc-attempted-username").count() == 1


def test_la_consola_de_cuenta_de_keycloak_esta_cerrada(keycloak, pagina):
    consulta = urllib.parse.urlencode({
        "client_id": "account-console", "redirect_uri": f"{keycloak.url}/realms/techstore/account/",
        "response_type": "code", "scope": "openid", "code_challenge": RETO, "code_challenge_method": "S256"})
    pagina.goto(f"{keycloak.url}/realms/techstore/protocol/openid-connect/auth?{consulta}")
    assert pagina.locator("#kc-login").count() == 0


def test_H1_E20_pedro_no_ingresa(keycloak, pagina):
    vueltas = escuchar_vuelta(pagina, WEB)
    pagina.goto(direccion(keycloak, WEB))
    escribir(pagina, "pedro", keycloak.clave("pedro"))
    pagina.wait_for_load_state("networkidle")
    assert pagina.locator("#kc-login").count() == 1 and not vueltas


# ---------- Cambio de persona y 12 horas (research R5) ----------

def cerrar(k, pagina, cliente, **datos):
    """Abre el cierre de sesión de Keycloak. Devuelve si pidió confirmar."""
    vueltas = escuchar_vuelta(pagina, cliente)
    consulta = urllib.parse.urlencode({"client_id": cliente, "post_logout_redirect_uri": SALIDA[cliente], **datos})
    pagina.goto(f"{k.url}/realms/techstore/protocol/openid-connect/logout?{consulta}")
    pidio = not vueltas
    if pidio:
        pagina.click("#kc-logout", no_wait_after=True)
        for _ in range(100):
            if vueltas:
                break
            pagina.wait_for_timeout(100)
    assert vueltas, pagina.inner_text("body")
    return pidio


@pytest.mark.parametrize("cliente", [APP, WEB])
def test_R5_luis_ingresa_aunque_ana_no_cerro_su_sesion(keycloak, pagina, cliente):
    ana = ingresar(keycloak, pagina, cliente, "ana")
    vueltas = escuchar_vuelta(pagina, cliente)
    pagina.goto(direccion(keycloak, cliente))
    # Keycloak propone a Ana y pide su contraseña; Luis elige entrar con otro usuario
    assert pagina.input_value("#kc-attempted-username") == "ana" and not vueltas
    pagina.click("#reset-login")
    escribir(pagina, "luis", keycloak.clave("luis"))
    luis = tokens(keycloak, cliente, esperar(pagina, vueltas))
    assert leer(luis["access_token"])["sub"] == sub("202")
    assert leer(luis["id_token"])["sid"] != leer(ana["id_token"])["sid"]


def test_R5_reingresar_sin_cerrar_conserva_la_hora_anterior(keycloak, pagina):
    """Por esto se usa el plan B. Si falla tras actualizar Keycloak, quizá ya no haga falta."""
    ingresar(keycloak, pagina, APP, "ana")
    time.sleep(10)
    vueltas = escuchar_vuelta(pagina, APP)
    pagina.goto(direccion(keycloak, APP))
    escribir(pagina, None, keycloak.clave("ana"))
    assert tokens(keycloak, APP, esperar(pagina, vueltas))["refresh_expires_in"] <= DOCE_HORAS - 10


@pytest.mark.parametrize("cliente", [APP, WEB])
def test_R5_plan_B_cerrar_antes_de_ingresar(keycloak, pagina, cliente):
    assert not cerrar(keycloak, pagina, cliente), "sin sesión anterior no debe pedir nada"
    ingresar(keycloak, pagina, cliente, "ana")
    time.sleep(10)
    assert cerrar(keycloak, pagina, cliente), "con una sesión anterior pide confirmar"
    # Luis encuentra la página limpia y sus 12 horas empiezan de cero
    luis = ingresar(keycloak, pagina, cliente, "luis")
    assert leer(luis["access_token"])["sub"] == sub("202")
    assert luis["refresh_expires_in"] > DOCE_HORAS - 10


@pytest.mark.parametrize("cliente", [APP, WEB])
def test_H1_E13_cerrar_con_id_token_no_pide_confirmar(keycloak, pagina, cliente):
    ana = ingresar(keycloak, pagina, cliente, "ana")
    assert not cerrar(keycloak, pagina, cliente, id_token_hint=ana["id_token"])
    estado, error = canjear(keycloak, cliente, grant_type="refresh_token", refresh_token=ana["refresh_token"])
    assert (estado, error["error"]) == (400, "invalid_grant")
    escuchar_vuelta(pagina, cliente)
    pagina.goto(direccion(keycloak, cliente))
    assert pagina.input_value("#username") == ""


@pytest.fixture
def tokens_de_un_segundo(keycloak):
    """Los tokens de la app vencen casi al nacer, sin esperar sus 5 minutos."""
    clientes = f"{keycloak.url}/admin/realms/techstore/clients"
    _, [app] = pedir(f"{clientes}?clientId={APP}", token=clave_admin(keycloak))

    def durar(segundos):
        cuerpo = {**app, "attributes": {**app["attributes"], "access.token.lifespan": segundos}}
        req = urllib.request.Request(f"{clientes}/{app['id']}", json.dumps(cuerpo).encode(), method="PUT", headers={
            "Authorization": f"Bearer {clave_admin(keycloak)}", "Content-Type": "application/json"})
        urllib.request.urlopen(req, timeout=30).close()

    durar("1")
    yield
    durar(app["attributes"].get("access.token.lifespan", ""))


def test_H1_E14_la_app_cierra_la_sesion_sin_abrir_el_navegador(keycloak, pagina, tokens_de_un_segundo):
    ana = ingresar(keycloak, pagina, APP, "ana")
    # El caso normal: ya renovó su sesión y el id_token del ingreso está vencido
    time.sleep(3)
    assert leer(ana["id_token"])["exp"] < time.time()
    estado, nuevo = canjear(keycloak, APP, grant_type="refresh_token", refresh_token=ana["refresh_token"])
    assert estado == 200, nuevo
    datos = urllib.parse.urlencode({"client_id": APP, "id_token_hint": ana["id_token"]}).encode()
    with urllib.request.urlopen(f"{keycloak.url}/realms/techstore/protocol/openid-connect/logout", datos, timeout=30) as r:
        assert r.status == 200
    estado, error = canjear(keycloak, APP, grant_type="refresh_token", refresh_token=nuevo["refresh_token"])
    assert (estado, error["error"]) == (400, "invalid_grant")
