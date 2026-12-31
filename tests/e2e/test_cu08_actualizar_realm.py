"""CU-08, historia 5: llevar los cambios del realm a un Keycloak que ya tiene cuentas (specs/009, T099)."""
import base64
import hashlib
import hmac
import json
import struct
import time
import urllib.error
import urllib.parse
import urllib.request

NUEVOS = {"techstore-web-account", "techstore-app-account", "techstore-code-check"}
FLUJO = "techstore-solo-codigo"


def pedir(url, metodo="GET", datos=None, token=None, forma=False):
    cuerpo = None
    if datos is not None:
        cuerpo = (urllib.parse.urlencode(datos) if forma else json.dumps(datos)).encode()
    req = urllib.request.Request(url, cuerpo, method=metodo)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    if cuerpo and not forma:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            texto = r.read().decode()
            return r.status, json.loads(texto) if texto else None
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "null")


class Admin:
    def __init__(self, k):
        # Con «localhost», Windows prueba antes otra dirección y cada llamada tarda más
        self.k, self.url = k, k.url.replace("localhost", "127.0.0.1")
        self.vence = 0

    def __call__(self, ruta="", metodo="GET", datos=None):
        if time.monotonic() > self.vence:
            _, r = pedir(f"{self.url}/realms/master/protocol/openid-connect/token", "POST", forma=True, datos={
                "grant_type": "password", "client_id": "admin-cli", "username": "admin",
                "password": self.k.entorno.valores()["TECHSTORE_KEYCLOAK_ADMIN_PASSWORD"]})
            self.token, self.vence = r["access_token"], time.monotonic() + 40
        codigo, r = pedir(f"{self.url}/admin/realms/techstore{ruta}", metodo, datos, self.token)
        assert codigo < 300, (ruta, codigo, r)
        return r


def codigo_celular(clave):
    h = hmac.new(clave.encode(), struct.pack(">Q", int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return f"{(struct.unpack('>I', h[i:i + 4])[0] & 0x7FFFFFFF) % 1_000_000:06d}"


def comprobar(k, **datos):
    """Como lo hará el servidor: usuario y código, sin contraseña (research R21)."""
    return pedir(f"{k.url}/realms/techstore/protocol/openid-connect/token", "POST", forma=True, datos={
        "grant_type": "password", "client_id": "techstore-code-check",
        "client_secret": k.entorno.valores()["TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET"], **datos})


def cuentas(admin):
    return {u["username"]: (u["id"], u["enabled"], [(c["id"], c["type"], c["createdDate"])
                                                    for c in admin(f"/users/{u['id']}/credentials")])
            for u in admin("/users?max=100")}


def test_CU_08_actualizar_suma_lo_nuevo_y_conserva_las_cuentas(keycloak):
    admin = Admin(keycloak)
    # Como quedó un Keycloak creado antes de la historia 5
    for c in admin("/clients?max=100"):
        if c["clientId"] in NUEVOS:
            admin(f"/clients/{c['id']}", "DELETE")
    for f in admin("/authentication/flows"):
        if f["alias"] == FLUJO:
            admin(f"/authentication/flows/{f['id']}", "DELETE")
    admin("/events/config", "PUT", {"enabledEventTypes": ["USER_DISABLED_BY_TEMPORARY_LOCKOUT"]})
    borrar = admin("/authentication/required-actions/delete_account")
    admin("/authentication/required-actions/delete_account", "PUT", {**borrar, "enabled": True})
    antes = cuentas(admin)

    # La segunda vez no cambia nada ni falla
    for _ in range(2):
        codigo, salida = keycloak.crear_cuentas("-Actualizar")
        assert codigo == 0, salida
        assert "CODE_CHECK_SECRET" not in salida
        assert keycloak.entorno.valores()["TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET"] not in salida

        clientes = {c["clientId"]: c for c in admin("/clients?max=100")}
        assert NUEVOS <= set(clientes)
        assert not clientes["account"]["enabled"] and not clientes["account-console"]["enabled"]
        assert clientes["techstore-code-check"]["defaultClientScopes"] == []
        assert clientes["techstore-web-account"]["optionalClientScopes"] == []
        assert "UPDATE_CREDENTIAL" in admin("/events/config")["enabledEventTypes"]
        assert not admin("/authentication/required-actions/delete_account")["enabled"]
        assert admin("/authentication/required-actions/CONFIGURE_TOTP")["config"] == {"max_auth_age": "43200"}
        pasos = admin(f"/authentication/flows/{FLUJO}/executions")
        assert [(p["providerId"], p["requirement"]) for p in pasos] == [
            ("direct-grant-validate-username", "REQUIRED"), ("direct-grant-validate-otp", "REQUIRED")]
        assert cuentas(admin) == antes


def test_CU_08_el_cliente_del_codigo_no_acepta_una_contrasena(keycloak):
    clave = keycloak.valores()["TECHSTORE_ELENA_OTP_SECRET"]
    for usuario in ("elena", "ana"):
        respuesta, r = comprobar(keycloak, username=usuario, password=keycloak.clave(usuario))
        assert respuesta >= 400 and "access_token" not in r

    codigo, r = comprobar(keycloak, username="elena", totp=codigo_celular(clave))

    assert codigo == 200, r
    datos = json.loads(base64.urlsafe_b64decode(r["access_token"].split(".")[1] + "=="))
    # Sin alcances no dice de quién es ni a qué servicio entra
    assert "sub" not in datos and "aud" not in datos, datos
