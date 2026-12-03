# Manual de usuario

**Análisis de señales electrocardiográficas sintéticas para la enseñanza de ritmos cardíacos**

CardioSim B2B · Samsung Innovation Campus · Módulo de Python · Ecuador 2026

Abre la [aplicación en GitHub Pages](https://mateo197802.github.io/cardiosim-b2b/) o sigue las [instrucciones de ejecución local](../README.md#ejecución-local) para iniciar también FastAPI.

## Explorar y medir una señal

1. En **Learning**, selecciona un patrón de la lista. Puedes filtrar por familia o por nombre.
2. Observa la morfología y la regularidad en el barrido dinámico. El control de audio ajusta o silencia el tono sintético.
3. Cambia a la tira de seis segundos. Identifica las marcas R y estima la frecuencia multiplicando por diez el número de complejos QRS.
4. Activa el compás, coloca los extremos entre dos ondas R consecutivas y lee la separación en milisegundos. Divide 60 000 por ese intervalo para estimar la frecuencia en latidos por minuto. Las mediciones en pantalla son aproximadas.
5. Consulta la ficha para contrastar lo observado con la descripción del patrón. El [catálogo](DOCUMENTO_MAESTRO_INSTRUCCIONES_Y_CONTENIDO_COMPLETO.md#catálogo-de-ritmos) reúne los patrones del ejercicio.

## Comparar casos cardiovasculares ficticios

En **Heart Disease Prediction**, carga un caso preconfigurado o completa los 11 campos. Compara el porcentaje y las dimensiones del gráfico radar entre casos. GitHub Pages emplea un puntaje heurístico. La instalación local con FastAPI puede mostrar el resultado de una regresión logística ajustada con el CSV incluido. Usa estos resultados únicamente en ejercicios docentes.

## Practicar la identificación

1. En **Game**, inicia un desafío y observa la tira sin etiqueta.
2. Selecciona el ritmo que explique la regularidad, las ondas P y los complejos QRS visibles.
3. Revisa la respuesta y el criterio mostrado. Abre **Modo Prep** para consultar ese ritmo en el atlas.
4. Usa el contador de aciertos e intentos para registrar tu desempeño en la sesión.
