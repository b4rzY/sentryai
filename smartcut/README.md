# SmartCut

Ejecutar node --test test.mjs y python -m http.server 8082 --bind 127.0.0.1
desde smartcut. Abrir http://127.0.0.1:8082/. Cada placa o retazo es independiente.
Coordenadas en mm desde esquina superior izquierda, X derecha e Y abajo.
Orden descendente de área, menor hueco compatible y cortes de guillotina
vertical y luego horizontal. Cada corte consume el ancho completo indicado,
sin aceptar sobrantes menores que ese ancho. Sin giro, defectos, márgenes,
restricciones de máquina, garantía de óptimo o estimación de ahorro.
Las pruebas cubren conservación de área, determinismo, límites, solapamiento,
retazo exacto, pieza inviable y entradas inválidas.
