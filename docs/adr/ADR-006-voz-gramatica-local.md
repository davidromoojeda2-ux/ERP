# ADR-006 Comandos de voz con reconocimiento en el dispositivo y gramática local; LLM solo como respaldo en línea (fase 2)

| Campo | Valor |
|---|---|
| Estado | Propuesta. La valida la persona responsable del proyecto antes del Sprint 13, con el conjunto de 200 frases del piloto |
| Fecha | 2026-12-04 |
| Requisitos | RF-VOZ-01..11, RF-POS-12, RN-09, RNF-03, RNF-14; `docs/02` §7 |
| Relacionados | ADR-003 (app nativa), ADR-005 (offline-first), ADR-016 (el LLM del bot de leads es otro uso, en la nube) |

## Contexto
El POS acepta comandos de voz para buscar, agregar, consultar stock, precio y garantía, y preparar el cobro (RF-VOZ-01..09). Restricciones:
- Transcribir e interpretar en menos de 1,5 s con al menos 95 % de intenciones correctas en el conjunto de 200 frases (RNF-03).
- Funcionar sin conexión con reconocimiento en el dispositivo; Android 13 o superior para la voz sin conexión (RF-VOZ-10, RNF-14).
- La voz nunca confirma un pago, una anulación ni un descuento por encima del límite (RN-09). El PIN nunca se dicta por voz.
- El audio no se graba ni se envía al servidor (`docs/02` §7.3). Tienda con ruido.

Si no se decide, la voz quedaría atada a un servicio en la nube que no funciona en contingencia, o a un modelo que puede inventar acciones.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **`SpeechRecognizer` de Android (en el dispositivo) + gramática local determinista + búsqueda difusa local** | Sin conexión; rápido; predecible y fácil de probar frase por frase; sin costo por uso; el audio no sale del equipo | Solo entiende lo que la gramática prevé; hay que mantener sinónimos y patrones en español peruano | Bajo; el riesgo es la cobertura de frases, medible con el conjunto de 200 |
| Reconocimiento en la nube + LLM que interpreta todo | Entiende frases libres | No funciona sin conexión; latencia variable; costo por uso; puede proponer acciones no permitidas; el audio sale del equipo | Alto: incumple RF-VOZ-10 y complica RN-09 |
| Modelo de reconocimiento propio embebido (por ejemplo, Whisper o Vosk en el dispositivo) + gramática | Sin conexión también en Android 10–12 | Tamaño del modelo, consumo de batería y latencia en tablets modestas; mantener el modelo | Medio–alto; se reconsidera solo si el reconocedor del sistema no alcanza RNF-03 |

## Decisión
Se propone **reconocimiento con `SpeechRecognizer` (en el dispositivo cuando esté disponible) y una gramática local determinista**, sin LLM en la ruta crítica:
- `VoiceCommandParser` normaliza números, detecta la intención por patrones y extrae entidades; `ProductMatcher` busca en local (FTS4, sinónimos, trigramas); `CommandExecutor` llama a las mismas acciones del ViewModel que la interfaz táctil.
- Activación solo con "pulsar para hablar"; la app muestra "Entendí: …" antes de ejecutar. Descuento, cobro y vaciar carrito se confirman en pantalla (RN-09).
- Diccionario de sinónimos editable desde el ERP.
- Si el reconocimiento en el dispositivo no está disponible, se usa el reconocedor estándar en línea y se avisa.
- **Fase 2:** un intérprete con LLM solo para las frases que la gramática no entienda, solo en línea y sin ejecutar nada sin confirmación (RF-VOZ-11).

## Consecuencias
- Más fácil: probar la voz con pruebas unitarias por frase; operar en contingencia; cumplir la privacidad del audio.
- Más difícil: ampliar la cobertura exige agregar patrones y sinónimos; los equipos con Android 10–12 no tienen voz sin conexión.
- Vigilar: precisión y latencia con el conjunto de 200 frases grabadas en el piloto; frases no entendidas (registradas como intención fallida, sin audio); ruido en cajas de alto tráfico.
- Revisar al cierre del Sprint 13 con los resultados de RNF-03 y al iniciar la Fase 2.
