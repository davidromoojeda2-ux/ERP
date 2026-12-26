# Quickstart: comprobar los paquetes

Requisitos: entorno local de `docs/manual-comandos.md` y las cuentas de ejemplo.

1. **Pruebas del backend** (`backend/`): `mvn verify`. Usa módulos de ejemplo. E12 y E15 se completan con la pantalla de perfiles de CU-19.
2. **Solo el Básico:** arranca con `TECHSTORE_PACKAGES=BASIC` y entra como Administradora. Usuarios funciona y ningún otro paquete se nombra (E6, E9, E16).
3. **Valor incorrecto:** `TECHSTORE_PACKAGES=COMPRAS`. El servidor no arranca y muestra el valor y los códigos válidos (E8).
4. **Navegador:** `python -m pytest tests/e2e/test_rf_lic_01_paquetes.py`. Solo con el Básico, `/compras` termina en Inicio (E3). La diferencia con «Sin acceso» (E4) se prueba apagando Perfiles en la base, porque hoy solo hay módulos del Básico; las pruebas de rutas de la web la cubren con módulos de ejemplo.
5. **Tiempo:** cambia la variable, reinicia y mide: menos de 5 minutos (SC-002). El 2026-12-26, en local, detener y arrancar el servidor con otros paquetes tomó unos 13 segundos.

Catálogo llega en el Sprint 4 y Compras en el 7. Hasta entonces, encender y apagar un paquete vendible se comprueba solo con las pruebas del paso 1.
