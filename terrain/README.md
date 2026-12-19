# Perfil métrico local

Desde terrain ejecutar node --test test.mjs y python -m http.server 8081 --bind 127.0.0.1
y abrir http://127.0.0.1:8081/. Mover Y a 11 para probar falta de cobertura.
La exportación JSON conserva entrada, versión, origen, procedencia, escala,
controles, error máximo 3D observado, perfil, proyección horizontal y pendientes.

Malla regular sintética en metros desde (0,0). Interpolación bilineal sin extrapolar.
Escala uniforme, giro positivo antihorario en grados sobre Z, luego traslación
a marco local este, norte, arriba. Tres primeros controles no alineados.
La pendiente media por tramo es 100 por desnivel dividido por distancia horizontal.
Ángulo en grados por atan2. El perfil une las muestras solicitadas, no estima
extremos interiores. El límite de 1 cm solo prueba el ejemplo.

Para importar una superficie futura exigir autorización de levantamiento o fotos,
procedencia y versión, datum horizontal y vertical, calibración y escala medidas,
puntos independientes de control, cobertura y umbral fijado por el responsable.
Preparar una grilla métrica completa fuera del navegador y validar sus controles.
No se admiten imágenes ilustrativas como medición. Sin cámara, mapas externos,
reconstrucción, pronóstico temporal ni certificación.
