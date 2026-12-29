"""Genera contracts/examples/price-math.json: 1 000 casos de cálculo de precios (RF-CAT, SC-003).

Hace la cuenta con `decimal`, aparte de las dos versiones que prueba: `PriceMath` en Java y
`price-math.ts` en la web. La semilla es fija: ejecutarlo otra vez da el mismo archivo.

Uso: python tools/contracts/generar_price_math.py [--check]
"""

import json
import random
import sys
from decimal import ROUND_HALF_UP, Decimal, localcontext
from pathlib import Path

DESTINO = Path(__file__).resolve().parents[2] / "contracts" / "examples" / "price-math.json"
CASOS = 1000
IGV = Decimal("1.18")
CENTIMO, ENTERO = Decimal("0.01"), Decimal("1")


def redondear(valor, a=CENTIMO):
    return valor.quantize(a, rounding=ROUND_HALF_UP)


def resolver(nombre, monto, moneda="PEN", con_igv=True, impuesto="GRAVADO", cambio=None,
             sentido=None, porcentaje=None, a_enteros=False, costo=None):
    monto = Decimal(monto)
    soles = monto * (Decimal(cambio) if moneda == "USD" else 1)
    gravado = impuesto == "GRAVADO"
    paga = redondear(soles * IGV if gravado and not con_igv else soles)
    neto = redondear(soles / IGV if gravado and con_igv else soles)

    ajustado = None
    if porcentaje is not None:
        factor = Decimal(porcentaje) / 100
        ajustado = redondear(monto * (1 + factor if sentido == "UP" else 1 - factor))
        if a_enteros:
            ajustado = redondear(redondear(ajustado, ENTERO))

    ganancia = neto - Decimal(costo) if costo is not None else None
    return {
        "name": nombre,
        "amount": str(monto),
        "currency": moneda,
        "taxIncluded": con_igv,
        "taxAffectation": impuesto,
        "exchangeRate": cambio,
        "adjustment": None if porcentaje is None else
        {"direction": sentido, "percent": porcentaje, "toWhole": a_enteros},
        "unitCost": costo,
        "expected": {
            "customerPays": str(paga),
            "withoutTax": str(neto),
            "adjusted": None if ajustado is None else str(ajustado),
            "profit": None if ganancia is None else str(ganancia),
            "profitPercent": None if ganancia is None else int(redondear(ganancia / neto * 100, ENTERO)),
        },
    }


def conocidos():
    """Los montos que la especificación escribe a mano, y los bordes del redondeo."""
    return [
        resolver("RF-CAT-E22", "760.00", moneda="USD", con_igv=False, cambio="3.742"),
        resolver("RF-CAT-E44", "3599.00", sentido="DOWN", porcentaje="5", a_enteros=True),
        resolver("RF-CAT-E46", "3599.00", sentido="DOWN", porcentaje="15"),
        resolver("RF-CAT-E50", "3599.00", costo="2675.00"),
        resolver("RF-CAT-E51", "3059.00", costo="2675.00"),
        resolver("medio céntimo hacia arriba", "0.10", sentido="DOWN", porcentaje="5"),
        resolver("medio sol hacia arriba", "10.00", sentido="UP", porcentaje="5", a_enteros=True),
        resolver("céntimo y después entero", "9.99", sentido="DOWN", porcentaje="5", a_enteros=True),
        resolver("queda en 0", "0.40", sentido="DOWN", porcentaje="50", a_enteros=True),
        resolver("exonerado sin IGV", "100.00", con_igv=False, impuesto="EXONERADO"),
        resolver("inafecto en dólares", "100.00", moneda="USD", impuesto="INAFECTO", cambio="3.742"),
        resolver("pierde más de lo que cuesta venderlo", "1.18", costo="10.00"),
    ]


def al_azar(azar, numero):
    moneda = azar.choice(["PEN", "PEN", "USD"])
    con_ajuste, con_costo = azar.random() < 0.7, azar.random() < 0.7
    monto = Decimal(azar.randint(1, 10 ** azar.randint(2, 7))) / 100
    decimas = azar.randint(10, 500)
    return resolver(
        f"caso {numero}", str(redondear(monto)), moneda=moneda, con_igv=azar.random() < 0.5,
        impuesto=azar.choice(["GRAVADO", "GRAVADO", "GRAVADO", "EXONERADO", "INAFECTO"]),
        cambio=str(Decimal(azar.randint(1000, 9999)) / 1000) if moneda == "USD" else None,
        sentido=azar.choice(["UP", "DOWN"]),
        porcentaje=(str(decimas // 10) if decimas % 10 == 0 else str(Decimal(decimas) / 10)) if con_ajuste else None,
        a_enteros=azar.random() < 0.5,
        costo=str(redondear(monto * azar.randint(50, 130) / 100)) if con_costo else None)


def generar():
    azar = random.Random(20270222)
    casos = conocidos()
    casos += [al_azar(azar, n) for n in range(len(casos) + 1, CASOS + 1)]
    filas = ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in casos)
    return f"[\n{filas}\n]\n"


def main():
    with localcontext() as contexto:
        contexto.prec = 40
        texto = generar()
    if "--check" in sys.argv[1:]:
        if not DESTINO.is_file() or DESTINO.read_text(encoding="utf-8") != texto:
            sys.exit(f"{DESTINO.name} no coincide: ejecuta python tools/contracts/generar_price_math.py")
        print(f"{DESTINO.name} al día.")
        return
    DESTINO.write_text(texto, encoding="utf-8", newline="\n")
    print(f"Escrito {DESTINO.name} con {CASOS} casos.")


if __name__ == "__main__":
    main()
