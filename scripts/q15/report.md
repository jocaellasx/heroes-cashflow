# Revisión del cash flow forecast 2027 (USD'000)

La caja de apertura (4-ene-27, 6,1M) ya incluye la ampliación de capital de 5.000 del 14-dic-26, usada casi entera en el hedge unwind (4.545).

## 1. Los 5 casos

| Caso | Cierre 27-dic | Mínimo (semana) | ¿Por debajo de 4.000? |
|---|---|---|---|
| Base Off | 13.376 | 3.428 (26-abr) | Sí, 4 semanas (29-mar a 26-abr) |
| Upside Off | 14.066 | 4.012 (26-abr) | Margen de 12 |
| Base On | 10.000 | 4.578 (25-ene) | No |
| Upside On | 9.611 | 6.175 (25-ene) | No |
| Downside | 10.905 | 3.081 (26-abr) | Sí, 19-abr a 3-may |

**Base Off**
- EBITDA de 10,6M frente a 17,4M de presupuesto (−6,8M). El 73% del gap es HTL: coste central de −8,8M frente a −3,8M del presupuesto "HTL Lite" (−5,0M). El resto: BOB −0,9M, ILT −0,5M, KGP −0,2M, TUT −0,2M y SMO +0,1M.
- El circulante aporta +2,4M, todo de las marcas Amazon (+5,3M: venden stock que no reponen +2,7M y cobran 2,3M de saldos de 2026). TUT, ILT y SMO consumen −2,0M y HTL −1,0M de IVA.
- Excepcionales −3,1M, deuda −1,4M e impuestos −0,85M.
- El valle de abril viene de 1,47M el 29-mar (severance + bonus HTL 3), el bonus SLT de marzo y el IVA trimestral de TUT (0,65M).

**Upside Off**
- Es el Base sin el recorte del −5% en cobros Q1 de TUT (+536) y con menos recorte en SMO (+177). ILT, Amazon y HTL no cambian.

**Base On (cierre de la venta el 1-feb)**
- Cobra 8,75M en feb–mar, lo que elimina el valle de abril. Pierde el EBITDA (−4,6M) y el circulante (−6,3M) de las marcas, más excepcionales del deal (−1,8M). Cierra 3,4M por debajo del Off.

**Upside On (cierre el 4-ene)**
- El upside de TUT/SMO (+0,7M) lo anula el cierre anticipado: enero de Amazon pasa al comprador al mismo precio (≈−1,1M).

**Downside**
- Ventas de 2027 planas sobre 2026: EBITDA −3,6M (TUT −1,3M, ILT −1,2M, SMO −1,1M).
- Lo compensan en parte menos stock (+0,65M), menos impuesto en Australia (+0,34M) y no pagar el bonus SLT (+0,375M). Amazon igual que el Base Off.

## 2. Diferencias entre casos (cierre)

| Comparación | Δ caja | Drivers principales |
|---|---|---|
| Upside Off vs Base Off | **+690** | TUT: cobros Q1 sin el recorte +536 (log −23). SMO: cobros +177, que se barren a HTL. Resto 0 |
| Downside vs Base Off | **−2.471** | EBITDA −3.620 (TUT −1.319, ILT −1.168, SMO −1.132). Circulante +650 (SMO +629, ILT +418, TUT −397). Impuesto ILT +342 y bonus SLT no pagado +375. Flexport/HSBC −224 |
| On vs Off (Base) | **−3.376** | Precio de venta +8.750 (ONC 3.542, BOB 3.065, HTL 2.143). Pérdida de EBITDA de las marcas −4.550 (ONC −2.146, KGP −1.459, BOB −945), con un ahorro en HTL de +1.000. Circulante de las marcas −6.265 (ONC −1.964, KGP −1.867, BOB −2.434; los 2.311 de saldos 2026 desaparecen). Excepcionales del deal −1.844 (bonus 996, fees 648, caja que se queda en KGP 200). Flexport −600 |
| Upside On vs Base On | **−389** | TUT +513 de caja (cobros) y SMO +116 de EBITDA. Cierre el 4-ene: EBITDA ONC/BOB/KGP −473 y circulante −615. HTL recibe 678 menos en barridos |

## 3. Lo que no cuadra

1. **HTL Lite está en el presupuesto pero no en el forecast.** HTL gasta −8.786 (Off) y −7.786 (On) frente a −3.818 de presupuesto, y aun así se pagan los 775 de "HTL Lite severance". Pagamos la reestructuración sin recoger el ahorro: entre 4,0M y 5,0M (bridge, fila `cv` de HTL).
2. **SMO gana más EBITDA que el presupuesto vendiendo un 26% menos** (cobros 13,1M frente a 17,7M; EBITDA 3.461 frente a 3.352). Logística 1,5M frente a 3,6M y overheads 1,4M frente a 2,4M (`cv` +3.094): faltan costes o los paga HTL. TUT igual a menor escala (costes 1,4M bajo presupuesto).
3. **El "Upside" no es un upside.** En Off solo quita un recorte del 5%, y SMO sigue con "prudence, half of the FY27 budget" (−1.525). En On cierra peor que el Base (−389) porque adelantar el cierre regala enero al comprador. Hay que ajustar el precio por la fecha de cierre (locked box) o cambiar el nombre del caso.
4. **El Off parece mejor que el On (+3,4M) solo porque "cosecha" las marcas.** Incluye +2,7M de stock vendido y no repuesto, que no es repetible, y supuestos de Amazon etiquetados como "Downside" activos en el Base Off (PPC −25%, PPC capado al 16%, +3,1M de ahorro en el PPC de ONC). Además Upside Off y Downside tienen las marcas Amazon idénticas: no hay sensibilidad sobre 5,4M de EBITDA.
5. **En On faltan los 2.311 de cuentas a cobrar de 2026** (fila `k.ar` ausente). En un asset deal (ONC y BOB, 1.534) deberían quedarse en el vendedor o estar en el precio. Además ONC y BOB siguen pagando unos 2,7M de compras feb–may tras el cierre; hay que confirmar quién se queda ese stock.
6. **Base On cierra en 10.000,005 exactos.** Parece calibrado con los barridos o con un objetivo. Hay que confirmar que no hay plug.
7. **El Downside duplica la caída de ventas.** Suma "ventas planas 2026" y "operating cash at 2026 level" (TUT −2.046 y SMO −827 de cobros, unos 1,5M netos), y a la vez recorta compras por encima del COGS perdido. Pesimista en ventas, optimista en stock.
8. **IVA del Reino Unido fijo** (3.641) en todos los casos, aunque los cobros de TUT varían hasta 6,4M (`k.vat` de TUT entre +727 y +1.454).
9. **Impuestos.** TUT no paga impuesto de sociedades con 6,7M de EBITDA (¿pérdidas o group relief?). "HTL positive refund" figura como −466: si es devolución, el signo está invertido (swing de 932). Recortar 342 de PAYG australiano en el Downside es optimista, porque se calcula sobre el año anterior.
10. **Interco TUT↔ILT asimétrico.** TUT pierde 3.463 de cobros de ILT, pero solo se mueven 1.628 de compras (ILT desde mayo). Hay que verificar que ILT no siga pagando a TUT.
11. **Liquidez por entidad.** TUT en descubierto en enero (mínimo −573) y acaba con 5,1M sin barrer, mientras HTL baja a 539 en mayo. BOB por debajo de 200 cuatro semanas en enero.
12. **Datos poco fiables.** Las partidas "upl" figuran como activas sin efecto en caja ("zz" −3.000; "Shopify loan" ILT ±1.872: si es real, falta su devolución). El detalle `lines_2027` no cuadra con los bloques (`one` de ONC −3.955 frente a 0; HTL +1.570 frente a −2.887). La apertura del Downside cambia los barridos de dic-26 (ILT +379, HTL −339).
