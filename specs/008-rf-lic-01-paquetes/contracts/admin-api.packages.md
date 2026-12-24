# Propuesta de contrato

Cambio compatible en `contracts/openapi/admin-api.yaml`, para `contract-designer`.

**`MyAuthorization`**, propiedad nueva y obligatoria en la respuesta de `getMyAuthorization`:

```yaml
availableModules:
  type: array
  uniqueItems: true
  description: Códigos de los módulos que tiene la instalación, aunque la persona no pueda abrirlos. Nunca nombra los que faltan (RF-LIC-03).
  items: { type: string, example: users }
```

- Se agrega al ejemplo `elena`: `availableModules: [users, profiles]`.
- `ProfileList`, `getPermissionCatalog` y las fichas de usuarios no cambian de forma: devuelven menos módulos.
- Un permiso no contratado enviado al guardar un perfil recibe el mismo 422 que uno que no existe.
- `mobile-api.yaml` no cambia.
- El evento que revisa el código del celular es interno de `identity`; no va en `contracts/events/`.
