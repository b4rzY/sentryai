# SENTRY Windows · contrato de prueba v1

Cliente de consola C++17 de solo lectura. Sin dependencia de Trama ni código
privado. El servidor de prueba usa la misma base y función de autorización
local que field. Solo ensaya identificadores sintéticos y la ausencia explícita
de una captura vinculada. No hay login, licencias ni firmas reales.
El ejecutable no solicita credenciales, no abre archivos de obra ni hace
cargas. El modo --local-test acepta exclusivamente el puerto fijo de pruebas
127.0.0.1:8197, sin redirecciones, cookies o autenticación HTTP automática.
Este endpoint HTTP desechable no admite tokens, datos reales ni uso público.

## Reproducir

Compilar el núcleo primero según docs/FIELD-INTEGRATION.md. Definir SENTRY_BIN
con la ruta al CLI y usar Python con ezdxf. Desde la raíz de la integración:

```sh
cmake -S companion -B build/companion
cmake --build build/companion --config Release
python companion/check.py build/companion/sentry_companion
```

En Windows con Visual Studio sustituir el último argumento por
build/companion/Release/sentry_companion.exe. Para probar localmente en
Windows con autorización, iniciar python companion/mock_api.py field/site.sqlite3
y desde otra terminal ejecutar el binario con --local-test. Usar la misma ruta
de base sintética que la interfaz web. Detener el servidor con Ctrl+C.
No ejecutar binarios de origen no verificado. Este paquete contiene fuentes.

En Linux, check.py transportó las respuestas HTTP por stdin al analizador
compilado, comprobó el cambio R4 a R5, seis denegaciones simuladas y cuatro
cuerpos inválidos. El adaptador WinHTTP se compiló de forma cruzada con
Zig 0.13.0 mediante zig c++ -target x86_64-windows-gnu -std=c++17 -Os -s
companion/main.cpp -lwinhttp -o build/SentryCompanion.exe. Se verificó formato
PE32+ x86-64. Falta probar WinHTTP, inicio de sesión y firma en Windows real.

## Siguientes etapas, aún sin habilitar

1. Una identidad por emisor y sujeto OIDC, con registros de cliente distintos.
   Web mediante inicio hospedado y sesión de servidor con cookie Secure,
   HttpOnly, SameSite, rotación y protección CSRF. Escritorio mediante navegador
   del sistema, flujo de código con PKCE y callback registrado. Seleccionar SDK
   mantenido del proveedor autorizado. No recoger contraseñas en SENTRY.
   Referencia: https://www.rfc-editor.org/rfc/rfc8252
2. Solo HTTPS con verificación de certificado. API común versionada para obra,
   revisión y referencias opacas de evidencia. Validar emisor, audiencia,
   caducidad y permisos por recurso en cada operación. El servidor determina
   usuario, empresa y permisos. Ningún privilegio por usar Windows. Tokens
   breves y de alcance mínimo. Usar almacén del sistema para persistencia
   autorizada y revocar sesión al cerrar o perder el dispositivo.
3. Inscripción consentida mediante clave no exportable de Windows CNG, TPM
   si está disponible. Usar librería estándar de prueba de posesión.
   Guardar solo clave pública e identificador aleatorio de inscripción,
   nunca HWID. Servidor comprueba vigencia, licencia, dispositivo y versión.
   Recuperación mediante reautenticación, revocación del equipo anterior,
   nueva inscripción y auditoría. Ningún secreto dentro del instalador.
4. Distribución solo tras autorización del titular. Firmar el artefacto final
   con Authenticode y sellado de tiempo, proteger la clave de firma fuera
   del repositorio y validar con SignTool verify /pa /v. Probar revocación,
   actualización y retirada en un Windows de prueba antes de publicar.
   https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool
