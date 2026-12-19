# SENTRY-AI Obra

Prototipo de obra para revisar planos vigentes, detectar desvíos temprano y
registrar evidencia antes de que los errores se vuelvan costosos. Usa datos
sintéticos. No es un producto listo para producción ni una certificación de
obra.

- [Demo pública Torre A](https://sentry-ai-obra.vercel.app/?plan=torre-a):
  ejemplo sin inicio de sesión, desplegado por separado desde
  `hack-cchc-2026/sentry-ai`. No usa este servidor de pruebas.
- [Vista previa Maestranza 3](https://maestranza-3.vercel.app/): referencia de una obra real, con avance fechado y mapa; no es una medición en vivo.
- [Traspaso a Astra 6.3](memory.md): decisiones provisionales y próximas pruebas.
- [Arquitectura](docs/ARCHITECTURE.md) y [contrato HTTP](docs/HTTP-CONTRACT.md).
- [Dirección visual de SENTRY](docs/PRODUCT-DESIGN-HANDOFF.md).

## Flujo del producto

![Flujo de SENTRY-AI: abrir QR, comparar con la revisión vigente, pausar si está obsoleto y enviar a revisión interna.](docs/assets/workflow.svg)

1. **Abre el QR del plano.** SENTRY identifica el plano y la revisión.
2. **Compara con la versión vigente.** Si el plano está obsoleto, el flujo digital se pausa y muestra el contexto de la alerta.
3. **Revisa la evidencia.** El encargado registra su decisión. Acusar recibo no reanuda el flujo.

### Vistas del prototipo

Capturas del modo Oscuro de la interfaz en un entorno de pruebas con datos sintéticos. El flujo no autoriza trabajos en obra.

| Vista general | Alerta de plano obsoleto |
|:---:|:---:|
| ![Vista general del control de obra y revisión vigente.](docs/assets/overview.png) | ![Pausa de revisión que compara el plano obsoleto R3 con el vigente R4.](docs/assets/revision-alert.png) |

| Desplazamiento de muro | Cambio de plano y presupuesto |
|:---:|:---:|
| ![Comparación de muro con muestra sintética de un desplazamiento central de 60 mm.](docs/assets/wall-offset.png) | ![Estimación de un cambio de plano con materiales, mano de obra y diferencia de presupuesto.](docs/assets/budget.png) |

La comparación de muros usa una muestra sintética; no valida mediciones con una cámara en terreno.

## Web y pruebas en Debian

Requisitos: CMake 3.20+, compilador C++23, SQLite 3.37+, Python 3 y Chromium
para las pruebas de navegador. Instala `ezdxf==1.4.5` y `playwright` en tu
entorno virtual de Python.

```sh
cmake -S . -B build -DSENTRY_FIELD_TESTS=ON
cmake --build build -j2
ctest --test-dir build --output-on-failure
cd field
python3 server.py luz 8102
```

Abre <http://127.0.0.1:8102/>. Para simular una revisión obsoleta abre
`/?plan=EL-01&rev=R3`; R4 es la vigente en el fixture. Guía:
[AutoCAD DXF, avisos y revisión](field/README.md). Solo se admiten
exportaciones DXF ASCII 2D acotadas, no archivos DWG nativos.

## Aplicaciones

- [Expo Go](phone/README.md): en `phone`, ejecuta `npm ci` y
  `npx expo start --go`; escanea el QR en la misma red privada. El preview usa
  datos de prueba locales. Quedan iPhone y Android físicos y, después,
  TestFlight.
- [Windows x64](companion/README.md): el ejecutable del hackathon no necesita
  firma. La prueba pendiente es abrirlo en Windows y verificar la revisión y
  alerta contra el mismo servidor que la web. Compilarlo o inspeccionarlo no
  sustituye esa ejecución.
- [Medición de muros](field/WALL.md): compara una pared observada con el plano
  aprobado. Los desplazamientos y la superposición se han probado con
  geometría sintética, no con mediciones reales de teléfono.
- [Bodega y presupuesto](field/CAMBIOS.md): flujo posterior a la revisión de
  planos. Separa costo estimado, stock y compras nuevas.

## Publicación

No expongas el servidor local ni su SQLite en Vercel. Antes de habilitar la
versión operativa hacen falta autenticación y permisos reales, almacenamiento
persistente privado y pruebas de aislamiento. El asistente local no usa una
API paga ni busca en Internet. No publiques credenciales, datos de clientes,
archivos de estudios sin permiso, módulos instalados ni cachés.
