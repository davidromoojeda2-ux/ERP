# ADR-006 Comandos de voz con reconocimiento solo en el dispositivo y gramática local; el intérprete con LLM de RF-VOZ-11 recibe solo texto

| Campo | Valor |
|---|---|
| Estado | Aceptada el 2026-12-05 por la persona responsable del proyecto, sin respaldo en la nube: el audio nunca sale de la tablet. La precisión y la latencia (RNF-03) se confirman con el conjunto de 200 frases del piloto al cierre del Sprint 13 |
| Fecha | 2026-12-04 (aceptada el 2026-12-05) |
| Requisitos | RF-VOZ-01..11, RF-POS-12, RN-09, RNF-03, RNF-14; `docs/02` §7 |
| Relacionados | ADR-003 (app nativa), ADR-005 (offline-first), ADR-016 (Claude como proveedor del LLM) |

## Contexto
El POS acepta comandos de voz para buscar, agregar, consultar stock, precio y garantía, y preparar el cobro (RF-VOZ-01..09). Restricciones:
- Transcribir e interpretar en menos de 1,5 s con al menos 95 % de intenciones correctas en el conjunto de 200 frases (RNF-03).
- Funcionar sin conexión con reconocimiento en el dispositivo; Android 13 o superior para la voz sin conexión (RF-VOZ-10, RNF-14).
- La voz nunca confirma un pago, una anulación ni un descuento por encima del límite (RN-09). El PIN nunca se dicta por voz.
- El audio no se graba ni se envía al servidor (`docs/02` §7.3). Tienda con ruido.

La propuesta inicial usaba el reconocedor en línea del sistema cuando la tablet no tuviera reconocimiento sin conexión. Ese reconocedor envía el audio de la tienda (voces de vendedores y clientes) a un tercero, lo que contradice §7.3 y obliga a informar un flujo transfronterizo de datos (Ley 29733).

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **`SpeechRecognizer` de Android solo en el dispositivo + gramática local determinista + búsqueda difusa local** | Sin conexión; rápido; predecible y fácil de probar frase por frase; sin costo por uso; el audio no sale del equipo | Solo entiende lo que la gramática prevé; hay que mantener sinónimos y patrones en español peruano; sin el paquete de voz en español, la caja no tiene voz | Bajo; el riesgo es la cobertura de frases, medible con el conjunto de 200 |
| Lo mismo, con el reconocedor en línea como respaldo | Más cajas con voz | El audio sale a un tercero; dos comportamientos distintos según la caja | Riesgo de privacidad (Ley 29733) |
| Reconocimiento en la nube + LLM que interpreta todo | Entiende frases libres | No funciona sin conexión; latencia variable; costo por uso; puede proponer acciones no permitidas; el audio sale del equipo | Alto: incumple RF-VOZ-10 y complica RN-09 |
| Modelo de reconocimiento propio embebido (por ejemplo, Whisper o Vosk en el dispositivo) + gramática | Sin conexión también en Android 10–12 | Tamaño del modelo, consumo de batería y latencia en tablets modestas; mantener el modelo | Medio–alto; se reconsidera solo si el reconocedor del sistema no alcanza RNF-03 |

## Decisión
Se decide **reconocimiento solo en el dispositivo con `SpeechRecognizer` y una gramática local determinista**, sin LLM en la ruta crítica:
- **Solo en el dispositivo.** La app crea el reconocedor en el dispositivo (`SpeechRecognizer.createOnDeviceSpeechRecognizer`) y nunca usa el reconocedor en línea. Antes de mostrar el micrófono comprueba que el paquete de voz en español esté instalado; si falta, o si el equipo tiene Android 12 o anterior, el micrófono no aparece, la caja se usa con la pantalla táctil y la pantalla de Inicio lo indica. Descargar el paquete de voz requiere internet una vez, pero no envía audio.
- `VoiceCommandParser` normaliza números, detecta la intención por patrones y extrae entidades; `ProductMatcher` busca en local (FTS4, sinónimos, trigramas); `CommandExecutor` llama a las mismas acciones del ViewModel que la interfaz táctil.
- Activación solo con "pulsar para hablar"; la app muestra "Entendí: …" antes de ejecutar. Descuento, cobro y vaciar carrito se confirman en pantalla (RN-09).
- Diccionario de sinónimos editable desde el ERP.
- **Prueba temprana del paquete de voz**, antes del Sprint 13: en el modelo de tablet elegido para las tiendas, instalar el paquete de voz en español sin conexión, confirmar que funciona en modo avión y medir latencia y precisión con una muestra de frases del conjunto de 200. Si no alcanza RNF-03, se evalúa la última opción de la tabla (modelo embebido) antes de construir la voz.
- **Intérprete con LLM (RF-VOZ-11, Sprint 19, prioridad C).** Solo para las frases que la gramática no entienda y solo con conexión. Usa Claude, el proveedor ya elegido en ADR-016, y recibe únicamente el texto transcrito, nunca audio. Devuelve una intención del mismo catálogo de la gramática (`docs/02` §7.2), que pasa por el mismo "Entendí: …" y las mismas confirmaciones táctiles de RN-09; no ejecuta nada por sí mismo.

## Consecuencias
- Más fácil: probar la voz con pruebas unitarias por frase; operar en contingencia igual que con conexión; cumplir la privacidad del audio sin avisos de transferencia.
- Más difícil: ampliar la cobertura exige agregar patrones y sinónimos; los equipos con Android 10–12, o sin el paquete de voz en español, no tienen voz; hay que instalar y verificar el paquete en cada tablet nueva.
- Vigilar: precisión y latencia con el conjunto de 200 frases grabadas en el piloto; frases no entendidas (registradas como intención fallida, sin audio); ruido en cajas de alto tráfico; porcentaje de cajas con voz disponible.
- Revisar al cierre del Sprint 13 con los resultados de RNF-03 y al iniciar el Sprint 19 (RF-VOZ-11).
