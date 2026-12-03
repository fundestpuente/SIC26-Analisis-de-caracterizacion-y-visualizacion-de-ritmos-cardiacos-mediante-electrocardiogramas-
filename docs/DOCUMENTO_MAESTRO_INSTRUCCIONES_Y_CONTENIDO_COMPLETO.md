# Documento técnico de CardioSim B2B

**Análisis de señales electrocardiográficas sintéticas para la enseñanza de ritmos cardíacos**

Samsung Innovation Campus · Módulo de Python · Ecuador 2026

## Fundamento electrocardiográfico

La derivación II mide la diferencia de potencial entre la pierna izquierda y el brazo derecho. En un trazado de referencia, la onda P representa la despolarización auricular, el complejo QRS la despolarización ventricular y la onda T la repolarización ventricular. El análisis del ritmo considera la regularidad, las relaciones temporales entre ondas P y complejos QRS y la morfología de esos complejos.

En papel, a 25 mm/s, cada milímetro horizontal equivale a 40 ms. Con una ganancia de 10 mm/mV, cada milímetro vertical equivale a 0,1 mV. En la aplicación estas escalas son referencias didácticas. El tamaño de la ventana, las escalas del trazado y el compás influyen en la lectura en pantalla.

## Modelo de señal

El modelo de un latido suma componentes gaussianos. Cada componente tiene una amplitud, un centro temporal y un ancho. Los parámetros y la programación de los latidos cambian según el patrón. Las ramas de fibrilación ventricular y asistolia generan señales con expresiones específicas. Las tiras se discretizan a 250 Hz y pueden incluir variación aleatoria.

ECGSYN describe un método de síntesis basado en ecuaciones diferenciales acopladas. CardioSim usa composición paramétrica y reglas por patrón. [McSharry et al., 2003](https://pubmed.ncbi.nlm.nih.gov/12669985/).

## Arquitectura y evidencia

- [Frontend](../frontend/) en React y TypeScript con Canvas 2D para el trazado, SVG para el compás y Web Audio para el tono.
- [Backend](../backend/) en FastAPI con catálogo, generador paramétrico y clasificador tabular.
- [Flujo de GitHub Pages](../.github/workflows/deploy-pages.yml) para publicar el frontend con síntesis y clasificación disponibles en el navegador.
- [Pruebas funcionales](../backend/tests/test_api.py) de la API. Los comandos están en la [sección de verificación](../README.md#verificación-técnica).

El clasificador emplea reglas en el navegador y una regresión logística en FastAPI cuando el ajuste y la inferencia están disponibles. El archivo local contiene 88 filas y 11 predictores. El esquema de variables se puede comparar con la documentación de UCI. La procedencia y la recodificación por fila quedan sin documentar. [Heart Disease, UCI](https://doi.org/10.24432/C52P4X).

## Catálogo de ritmos

Los descriptores orientan el reconocimiento de patrones. Los parámetros de cada señal simulada están en el [catálogo de la aplicación](../backend/app/data/rhythms_catalog.json). La tabla incluye 27 patrones y el escenario adicional de asistolia.

| # | Ritmo (Español / Inglés) | FC (lpm) | Regularidad | Onda P | Intervalo PR | Complejo QRS | Criterio Diagnóstico Clave |
|---|---|---|---|---|---|---|---|
| **1** | **Ritmo Sinusal Normal (NSR)** | 60 - 100 | Regular | Normal, positiva en II, precede a cada QRS | 120 - 200 ms | 60 - 100 ms | Despolarización fisiológica en NSA, relación P:QRS 1:1. |
| **2** | **Bradicardia Sinusal** | < 60 (40-59) | Regular | Idéntica morfología, positiva en II | 120 - 200 ms | 60 - 100 ms | Despolarización lenta del NSA en fase 4. |
| **3** | **Taquicardia Sinusal** | 101 - 160 | Regular | Presente (puede solaparse con T previa) | 120 - 200 ms | 60 - 100 ms | Descarga rápida del NSA mediada por tono simpático o fiebre. |
| **4** | **Arritmia Sinusal** | 60 - 100 | Irregular fásica | Morfología idéntica | 120 - 200 ms | 60 - 100 ms | Variación periódica del intervalo R-R con el ciclo respiratorio. |
| **5** | **Bloqueo de Salida Sinusal** | Variable (<60) | Pausas exactas | Ausente durante la pausa | 120 - 200 ms | 60 - 100 ms | La pausa súbita es un múltiplo exacto entero (2x, 3x) del ciclo P-P basal. |
| **6** | **Paro Sinusal (Pausa)** | Variable (<50) | Pausas súbitas | Ausente durante el paro | 120 - 200 ms | 60 - 100 ms | Falla del marcapasos NSA; pausa NO múltiplo del ciclo P-P (> 2.0 s). |
| **7** | **NSR con PAC (Extrasístole Auricular)** | 60 - 100 basal | Irregular por extrasístole | Prematura, contorno anormal o bífida | Variable | 60 - 100 ms | Latido ectópico auricular prematuro seguido de pausa no compensadora. |
| **8** | **Taquicardia Supraventricular (SVT)** | 150 - 250 | Estrictamente regular | Oculta en QRS o retrógrada | No medible | 60 - 100 ms | Reentrada intranodal (TRNAV); frecuencia muy rápida y QRS estrecho. |
| **9** | **Fibrilación Auricular (AFib)** | 110 - 180 (respuesta rápida) | Irregularmente irregular | Ausente; línea de base con ondas f caóticas | Inexistente | 60 - 100 ms | Múltiples micro-reentradas auriculares (350-600/min), ausencia de sístole auricular. |
| **10** | **Flutter Auricular (AFlutter)** | Aur: 300 / Vent: 150 (conducción 2:1) | Regular (si conducción fija) | Ondas F en "diente de sierra" continuas | Inexistente | 60 - 100 ms | Macrorreentrada típica en aurícula derecha sobre el istmo cavotricuspídeo. |
| **11** | **Ritmo Marcapasos Auricular** | 60 - 80 | Regular | Espícula previa artificial seguida de P | 120 - 200 ms | 60 - 100 ms | Espícula estrecha de marcapasos electrónico precediendo a la onda P. |
| **12** | **Bloqueo AV de 1° Grado** | 60 - 100 | Regular | Relación 1:1 fija con QRS | > 200 ms (constante) | 60 - 100 ms | Retraso uniforme en la conducción del nodo AV con PR alargado fijo. |
| **13** | **Bloqueo AV 2° Mobitz I (Wenckebach)** | Variable (<60) | Agrupamiento de latidos | Ondas P periódicas | Alargamiento progresivo | 60 - 100 ms | PR se alarga sucesivamente latido a latido hasta que una P no conduce. |
| **14** | **Bloqueo AV 2° Mobitz II** | 40 - 60 | Periódico | P no conducidas súbitas | Constante en conducidos | Frecuente > 120 ms | Bloqueo infranodal brusco sin alargamiento previo del PR. Alto riesgo de bloqueo completo. |
| **15** | **Bloqueo AV 2° Conducción 2:1** | 35 - 50 | Regular | Dos ondas P por cada complejo QRS | Fijo en el conducido | 80 - 120 ms | Conducción alternada: una onda P conduce a ventrículo y la siguiente se bloquea. |
| **16** | **Bloqueo AV de 3° Grado (Completo)** | 20 - 45 | Regular independiente | P marchan regulares independientes | Disociación AV completa | > 120 ms (escape ventricular) | Desconexión bioeléctrica total entre aurículas y ventrículos; ritmo de escape lento. |
| **17** | **NSR con PJC (Extrasístole de la Unión)** | 60 - 100 | Irregular por latido ectópico | Invertida en II o ausente | < 120 ms | 60 - 100 ms | Despolarización prematura originada en el nodo AV/haz de His. |
| **18** | **Ritmo de Escape de la Unión** | 40 - 60 | Regular | Invertida retrógrada u oculta | < 120 ms | 60 - 100 ms | Ritmo de rescate fisiológico ante fallo o bloqueo del nodo sinoauricular. |
| **19** | **Ritmo de la Unión Acelerado** | 61 - 100 | Regular | Invertida retrógrada | < 120 ms | 60 - 100 ms | Automatismo aumentado de la unión AV (típico en intoxicación digitálica o post-cirugía). |
| **20** | **Taquicardia de la Unión** | 101 - 180 | Regular | Invertida o incluida en ST | < 120 ms | 60 - 100 ms | Foco ectópico unional rápido con complejos QRS estrechos y P retrógradas. |
| **21** | **Marcapasos Auricular Errante (WAP)** | 60 - 100 | Ligeramente irregular | ≥ 3 morfologías distintas de P | Variable latido a latido | 60 - 100 ms | Migración sucesiva del foco marcapasos entre NSA, aurículas y unión AV. |
| **22** | **NSR con PVC (Extrasístole Ventricular)** | 60 - 100 | Interrumpido por latido bizarro | Ausente en latido ectópico | Inexistente en PVC | > 120 ms (ancho y deforme) | Despolarización ectópica ventricular precoz seguida de pausa compensadora completa. |
| **23** | **Ritmo Idioventricular (IVR)** | 20 - 40 | Regular lento | Ausente o retrógrada disociada | Inexistente | > 120 ms (muy ancho) | Escape ventricular terciario agónico generado en la red de Purkinje. |
| **24** | **Ritmo Idioventricular Acelerado (AIVR)** | 41 - 100 | Regular | Ausente o disociada | Inexistente | > 120 ms (ancho) | Marcapasos ventricular acelerado; marcador clínico clásico de reperfusión miocárdica. |
| **25** | **Taquicardia Ventricular (VTach)** | 101 - 250 | Regular | Disociada (fusión/capturas) | Inexistente | > 140 ms (muy ancho) | Reentrada rápida ventricular sobre cicatriz necrótica; riesgo inminente de colapso. |
| **26** | **Fibrilación Ventricular (VFib)** | 300 - 500 | Caótico total | Ausente | Inexistente | Inexistente (ondulaciones) | Despolarización caótica asincrónica ventricular; paro cardíaco con colapso inmediato. |
| **27** | **Ritmo con Marcapasos Ventricular** | 60 - 80 | Regular | Ausente | Inexistente | > 120 ms (con espícula previa) | Espícula artificial electromagnética estrecha seguida inmediatamente de QRS ancho. |
| **28** | **Asistolia Ventricular** | 0 | Línea plana | Ausente | Inexistente | Ausente | Ausencia de complejos QRS identificables en el escenario sintético. |
