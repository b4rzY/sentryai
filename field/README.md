# Control temprano de instalaciones · v1

Pruebas locales exclusivamente con casos sintéticos. Desde field, instalar
ezdxf==1.4.5 y playwright para Python. Ejecutar python -m unittest y
python browser_check.py con Chromium instalado o CHROMIUM apuntando al binario.
Pasaron cuatro pruebas y el recorrido móvil Chromium 143 de 390 × 844.
La prueba recorre alerta por URL QR, acuse, corrección, reinspección y consulta
entre dos empresas. No cubre lector óptico, autenticación real ni iPhone físico.

En terminales separadas desde la misma carpeta arrancar python server.py ana 8101
y python server.py luz 8102. Abrir http://127.0.0.1:8101/?plan=EL-01&rev=R3
y luego http://127.0.0.1:8102/ para el encargado. Recargar tras acciones de otro rol.
leo es encargado de otra obra y sol de otra empresa. Son identidades fijas de
prueba. Cualquiera con acceso local puede abrir esos puertos. Ningún envío externo.
El aviso se agrupa por empresa, obra, plano, versión vista y vigente.
El historial registra cada operación con hora UTC del servidor y referencia al caso.
Este almacenamiento experimental es independiente del flujo C++ anterior.

## Guía de revisión v1

EL-01 R4 es el plano vigente del pasillo. R3 está obsoleto. El encargado decide.
Antes o durante la ejecución, registrar evidencia insuficiente, pedir corrección,
registrar la intervención y revisar de nuevo. Nunca se concede conformidad.
Crear pasillo.dxf con python fixture.py y registrar R5 en Planos de AutoCAD.
Admite solo exportaciones ASCII 2D de líneas 1:1 en mm o m de hasta 100000 bytes.
Se guarda la ficha y huella del texto, no el archivo. No se aprueban versiones.
Faltan custodia del original, análisis aislado de archivos no confiables y revisión humana.
DWG queda para evaluación de permisos y costos de Autodesk APS. IFC sigue en el visor.

## Consulta y ruta privada

El catálogo de assistant_local.py materializa la guía v1 con revisión de la
obra y hallazgos visibles. Busca coincidencias de términos, cita y se abstiene.
No lee Internet, archivos generales ni credenciales del navegador.
Proveedor abstracto deshabilitado. Reservar SENTRY_PROVIDER_KEY y SENTRY_MODEL
solo en servidor. Límite local de 20 preguntas/minuto por actor y 240 caracteres.
Evaluar costo y calidad antes de activar un proveedor.

Para Vercel crear proyecto privado separado con protección de acceso en todos
los entornos. No servir esta carpeta como contenido estático. El adaptador
api/docs.py deniega por defecto y exige un resolvedor de sesión validada en
servidor. Antes de habilitarlo sustituir SQLite local por almacenamiento
persistente privado, validar membresía por recurso, proteger escrituras y probar
aislamiento, auditoría y cuotas compartidas. Nunca publicar la base o los documentos.
No hay despliegue. Próximos cortes separados: Visor 3D con reconstrucción autorizada
fuera del móvil, SmartCut con restricciones y retazos, y asistente generativo evaluado.
