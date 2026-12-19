# Mobile BIM zone viewer

Local integration surface for the product. The zone entry point accepts a
QR-compatible relative URL `./?zone=pb&rev=e6971d8` without camera permission.
This revision identifies the reference dataset only. Listen for the bubbling
`bim-selection` event with detail {zone, reference, globalId}. Deselection gives
a null ID. Never use these client fields to authorize a resource.

## Local run from mobile/

Use Python with IfcOpenShell 0.9.0.post1, npm and a WebGL2 browser.
Supply an authorized local copy of the pinned design IFC outside the served path.

```sh
npm ci --ignore-scripts
python convert.py /path/to/design.ifc
python -m http.server 8080 --bind 127.0.0.1
# In another shell in mobile/ with Playwright and Pillow
python -m playwright install chromium --only-shell
python test_mobile.py
```

Or set CHROMIUM to a local test executable. Passed on Chromium 143.0.7499.0
(Playwright, 390 × 844 touch emulation, software WebGL). Checks loading,
control width, drag, pinch, reset with raster tolerance, tap, list, keyboard
zoom, selection event and unknown zone. No physical iPhone, Safari, VoiceOver,
field lighting, network budget or performance certification. The geometry
size below excludes Three.js. Bundle dependencies before deployment.

## Provenance and limits

[IFC Schependomlaan.ifc](https://github.com/openBIMstandards/Archive-DataSetSchependomlaan/blob/e6971d897b60f04ea28b4e3f2acf80d05f269197/Design%20model%20IFC/IFC%20Schependomlaan.ifc)
by ROOT bv in Archicad for Hendriks Bouw en Ontwikkeling, dataset compiled by
Stijn van Schaijk, TU Eindhoven. [Archive license](https://github.com/openBIMstandards/Archive-DataSetSchependomlaan/blob/e6971d897b60f04ea28b4e3f2acf80d05f269197/LICENSE.MD)
lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[Historical notes](https://github.com/openBIMstandards/Archive-DataSetSchependomlaan/blob/e6971d897b60f04ea28b4e3f2acf80d05f269197/README-old.md)
describe academic permission. Confirm commercial redistribution scope before
publishing any geometry. Neither source nor derived geometry is included.
The converter verifies SHA-256, filters elevation zero walls and slabs,
triangulates in world coordinates and rounds to millimetres. From 49,286,967
bytes to 159,622 bytes locally, 383 unique GlobalIds with faces, 24 omitted
without faces. This is a partial design reference, unrelated to Torre A.
No installation measurements, approved drawings or capture data.

## Next product slice

Start with one authorized corridor and one conduit discipline before concealment.
Require authenticated sessions, tenant and per-site/resource checks, private
evidence storage, validation, idempotency, audit and cross-tenant tests before
connecting the viewer. Verify controls against ASVS. No certification claimed.
Obtain consent, record site, zone, GlobalId, approved revision, capture time
with offset and separate server receipt time. Preserve insufficient evidence
and stale revision states. Route missing evidence or suspected routing errors
to an accountable reviewer and record correction and human reinspection.
No automatic clearance. Require site-defined tolerances, control measurements
and calibrated references before any automated alignment or mixed reality.

## Reconstrucción experimental

El Visor 3D prepara un borrador local sin transmisión. El adaptador Python
recibe una referencia resuelta por servidor, registro de consentimiento y
permisos, instalación local y supervisor inyectado. No se aceptan rutas web.
Contrato basado en https://github.com/robbyant/lingbot-map#readme .
Ejecutar python -m unittest test_worker y python test_mobile.py desde mobile.
El ejecutor de prueba usa archivos vacíos y un proceso simulado. Iniciado solo
indica proceso vivo. No hay inferencia, salida métrica ni conexión entre procesos.

Antes de una prueba física en PC autorizada, comprobar NVIDIA y VRAM disponible,
controlador y PyTorch con CUDA (referencia upstream 2.8.0 y 12.8), fijar revisión
y verificar licencias y huellas de código, dependencias y pesos. Validar imágenes,
retirar metadatos personales y exigir consentimiento vigente. Usar carpeta privada
inmutable, supervisor con aislamiento de red y puertos, límites de memoria y tiempo,
sin descarga automática. Verificar dos o más vistas autorizadas, inspeccionar
resultado en entorno privado y contrastar escala y errores con controles externos
antes de cualquier medición. Sin GPU, costos ni transferencias en este corte.
