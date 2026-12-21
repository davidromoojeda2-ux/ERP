# Quickstart: validar H1-01

Comandos y mensajes: [contracts/comandos.md](contracts/comandos.md).

## Pruebas automáticas
1. `powershell -NoProfile -File infra/docker-wsl/docker-wsl.ps1 iniciar`
2. `pip install -r tests/infra/requirements.txt`
3. `python -m pytest tests/infra -v`

Esperado: los 14 escenarios en verde, sin tocar el entorno de la persona. Resultado del 2026-12-08: 31 pruebas en verde en 6 min.

## Con una persona (H1-01-E13, SC-001, SC-002)
Alguien que no hizo la historia sigue solo `infra/compose/README.md`:
1. Inicia el entorno y ve los tres servicios sanos.
2. Entra a Keycloak en `http://localhost:18080` con `admin` y la contraseña de `infra/compose/.env`.
3. Detiene e inicia otra vez en 2 minutos o menos.
4. Ejecuta `borrar-datos`, no confirma y comprueba que los datos siguen; luego confirma.

Resultado del 2026-12-08: la persona responsable del proyecto hizo las pruebas y confirmó que todo funciona. No anotó los tiempos.

| Medida | Tiempo | Origen |
|---|---|---|
| Primer inicio de la persona, con las imágenes ya descargadas | 35 s | Registros de Docker |
| Primer inicio con descarga | 1 min 49 s | Ensayo del diseño |
| Inicios siguientes | 24 s | Ensayo del diseño |
