# Guion para la defensa oral

**Análisis de señales electrocardiográficas sintéticas para la enseñanza de ritmos cardíacos**

CardioSim B2B · Samsung Innovation Campus · Módulo de Python · Ecuador 2026

## 1. Objetivo

Desarrollar un entorno web para estudiar la morfología y la temporalidad de un ECG sintético en derivación II y practicar el reconocimiento de ritmos. Presentar por separado el ejercicio de clasificación con variables cardiovasculares tabulares.

## 2. Síntesis de señales

- Describir la suma de componentes gaussianos para representar P, Q, R, S y T y explicar cómo su amplitud, anchura y posición temporal modifican el trazado.
- Explicar que las reglas por ritmo cambian el calendario de activaciones y que la fibrilación ventricular y la asistolia se simulan con expresiones específicas.
- Indicar que una tira de seis segundos a 250 Hz contiene 1 500 muestras. Las marcas R proceden del generador.

## 3. Demostración

1. Abrir el ritmo sinusal normal en la [aplicación publicada](https://mateo197802.github.io/cardiosim-b2b/) y observar varios ciclos en el barrido.
2. Cambiar a la tira de seis segundos. Contar los complejos QRS, multiplicar por diez y comparar con la frecuencia que resulta de un intervalo R–R medido con el compás.
3. Comparar la morfología del ritmo sinusal con un bloqueo AV o con fibrilación ventricular.
4. Resolver un desafío y abrir el ritmo en el atlas con el modo Prep.
5. Abrir un caso ficticio del módulo tabular y explicar cómo se construye el gráfico radar.

## 4. Clasificación con datos tabulares

En GitHub Pages, el resultado se calcula con reglas y una transformación logística en el navegador. En la modalidad con FastAPI, el servidor intenta ajustar una regresión logística sobre las 88 filas del CSV local y emplea 11 variables de entrada. El ajuste usa las filas disponibles. La trazabilidad del CSV, la convergencia del ajuste y la evaluación en datos independientes delimitan lo que se puede concluir sobre ese resultado.

## 5. Preguntas de defensa

- **¿Qué se puede comprobar durante la presentación?** La generación y visualización de tiras, el flujo de medición y la retroalimentación del ejercicio de identificación.
- **¿Qué representa el sonido?** Un tono sintético asociado al evento de latido en el monitor. Su reproducción depende del navegador.
- **¿Qué alcance tiene el porcentaje del módulo tabular?** Permite comparar casos de demostración bajo la implementación utilizada. Su uso se limita a la docencia.
- **¿Qué se necesitaría para evaluar el clasificador?** Procedencia y recodificación documentadas, una partición independiente y métricas de discriminación y calibración.
