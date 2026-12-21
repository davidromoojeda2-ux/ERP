# prototipos-v2/

Prototipos HTML de Tech Solutions con la dirección visual v2 (`docs/04-direccion-visual-v2.md`). Los enlaces de Figma están en `docs/README.md`.

## Dónde va cada archivo

| Carpeta | Qué va | Nombre |
|---|---|---|
| `web/` | Pantallas del ERP web y los estilos, datos o código que solo ellas usan | `web-<tema>.html` |
| `app/` | Pantallas de la app y de la caja, y los estilos, datos o código que solo ellas usan | `app-<tema>.html` (teléfono) y `pos-<tema>.html` (tablet) |
| `compartido/` | Lo que usan la web y la app, y las piezas comunes: `styles.css` (colores), `admin.css` y `admin.js`, `base.css` y `base.js` (formas suaves), `ruler.js`, catálogo, inventario y leads | Sin pantallas HTML |

## Reglas
- Ningún prototipo va suelto en esta carpeta.
- Desde una pantalla, lo compartido se enlaza así: `../compartido/styles.css`. Orden: `styles.css`, `admin.css`, catálogo o leads si se usan, `base.css` y, al final, lo propio de la pantalla.
- Toda pantalla usa las formas suaves: enlaza `base.css` y `base.js`. Cuando una pantalla reemplaza a otra, la anterior se borra en el mismo cambio; queda en el historial de git.
- Si un archivo de `web/` o `app/` pasa a usarse en las dos, se mueve a `compartido/` en el mismo cambio.
- Cada pantalla nueva se agrega a `tests/prototipos/verificar_prototipos.py`, solo con su nombre (`web-catalogo.html`). La prueba encuentra la carpeta y falla si un archivo está fuera de lugar.

## Verlos
Desde la raíz del proyecto:

```powershell
python -m http.server 4173 --directory prototipos-v2
```

Después abre, por ejemplo, `http://localhost:4173/web/web-catalogo.html`.
