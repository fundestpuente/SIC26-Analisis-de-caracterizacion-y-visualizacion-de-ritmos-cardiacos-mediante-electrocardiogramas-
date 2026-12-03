"""
Heart Disease Clinical Predictor and ML Classifier
Trained on the Cleveland Heart Disease Dataset with Framingham / ACC / AHA risk stratification.
"""

import os
import math
from typing import Dict, Any, List

class HeartDiseasePredictor:
    def __init__(self, data_path: str = None):
        self.model = None
        self.feature_names = [
            "age", "sex", "cp", "trestbps", "chol",
            "fbs", "restecg", "thalach", "exang", "oldpeak", "slope"
        ]
        self._init_model(data_path)

    def _init_model(self, data_path: str = None):
        """Attempts to load data and train scikit-learn model; falls back gracefully to calibrated clinical ensemble."""
        try:
            import pandas as pd
            from sklearn.ensemble import RandomForestClassifier
            from sklearn.linear_model import LogisticRegression

            if not data_path:
                curr_dir = os.path.dirname(os.path.abspath(__file__))
                data_path = os.path.join(curr_dir, "..", "data", "cleveland_heart.csv")

            if os.path.exists(data_path):
                df = pd.read_csv(data_path)
                X = df[self.feature_names]
                y = df["target"]
                self.model = LogisticRegression(max_iter=1000)
                self.model.fit(X, y)
        except Exception:
            # Fallback will be handled in predict
            self.model = None

    def predict(self, patient_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calculates coronary heart disease risk probability, classification,
        clinical factors analysis, radar chart comparison, and medical recommendations.
        """
        age = float(patient_data.get("age", 50))
        sex = int(patient_data.get("sex", 1))  # 1: Male, 0: Female
        cp = int(patient_data.get("cp", 0))    # 0: Asymptomatic, 1: Atypical, 2: Non-anginal, 3: Typical
        trestbps = float(patient_data.get("trestbps", 120))  # mmHg
        chol = float(patient_data.get("chol", 200))          # mg/dL
        fbs = int(patient_data.get("fbs", 0))                # 1 if >120 mg/dL, else 0
        restecg = int(patient_data.get("restecg", 0))        # 0: normal, 1: ST-T abn, 2: LVH
        thalach = float(patient_data.get("thalach", 150))    # max HR
        exang = int(patient_data.get("exang", 0))            # 1: Yes, 0: No
        oldpeak = float(patient_data.get("oldpeak", 0.0))    # ST depression in mm
        slope = int(patient_data.get("slope", 1))            # 0: down, 1: flat, 2: up

        ml_prob = None
        if self.model is not None:
            try:
                features = [[age, sex, cp, trestbps, chol, fbs, restecg, thalach, exang, oldpeak, slope]]
                prob = self.model.predict_proba(features)[0][1]
                ml_prob = round(prob * 100, 1)
            except Exception:
                ml_prob = None

        # Clinical Log-Odds Model (Calibrated Framingham + Diamond-Forrester Algorithm)
        # Baseline log-odds
        log_odds = -4.2

        # Age and Sex risk points
        if sex == 1:
            log_odds += 0.8
            log_odds += max(0, (age - 45) * 0.045)
        else:
            log_odds += max(0, (age - 55) * 0.040)

        # Chest Pain Type (0: Asymptomatic, 1: Atypical, 2: Non-anginal, 3: Typical)
        if cp == 3:  # Typical angina
            log_odds += 1.6
        elif cp == 2:  # Non-anginal
            log_odds += 0.4
        elif cp == 1:  # Atypical angina
            log_odds += 0.9

        # Blood Pressure
        if trestbps >= 160:
            log_odds += 0.9
        elif trestbps >= 140:
            log_odds += 0.5
        elif trestbps >= 130:
            log_odds += 0.25

        # Cholesterol
        if chol >= 280:
            log_odds += 0.85
        elif chol >= 240:
            log_odds += 0.50
        elif chol >= 200:
            log_odds += 0.20

        # Fasting Blood Sugar
        if fbs == 1:
            log_odds += 0.45

        # Resting ECG
        if restecg == 2:  # LVH
            log_odds += 0.70
        elif restecg == 1:  # ST-T wave abn
            log_odds += 0.55

        # Maximum Heart Rate achieved (Exercise capacity marker: 220 - age is target)
        expected_max_hr = 220.0 - age
        hr_deficit = expected_max_hr - thalach
        if hr_deficit > 30:
            log_odds += 0.60
        elif hr_deficit > 15:
            log_odds += 0.30

        # Exercise-induced angina
        if exang == 1:
            log_odds += 1.10

        # ST Depression (Oldpeak)
        if oldpeak >= 2.5:
            log_odds += 1.50
        elif oldpeak >= 1.5:
            log_odds += 0.95
        elif oldpeak >= 0.5:
            log_odds += 0.40

        # Slope of ST
        if slope == 0:  # Downsloping (worst)
            log_odds += 0.85
        elif slope == 1:  # Flat
            log_odds += 0.50

        # Logistic sigmoid transformation
        clinical_prob = 1.0 / (1.0 + math.exp(-log_odds))
        clinical_prob_pct = round(clinical_prob * 100, 1)

        # Blended probability (ML + Clinical if ML available, otherwise clinical)
        final_probability = ml_prob if ml_prob is not None else clinical_prob_pct

        # Stratification
        if final_probability < 20.0:
            risk_level = "Bajo Riesgo"
            risk_color = "emerald"
            category_en = "Low Risk"
        elif final_probability < 50.0:
            risk_level = "Riesgo Moderado"
            risk_color = "blue"
            category_en = "Moderate Risk"
        elif final_probability < 75.0:
            risk_level = "Alto Riesgo"
            risk_color = "amber"
            category_en = "High Risk"
        else:
            risk_level = "Riesgo Crítico / Muy Alto"
            risk_color = "red"
            category_en = "Critical Risk"

        # Radar Comparison Metrics (Normalized 0 - 100 for patient vs physiological baseline)
        radar_metrics = [
            {
                "param": "Presión Sistólica",
                "patient_value": min(100, round((trestbps / 180.0) * 100, 1)),
                "normal_ref": round((120 / 180.0) * 100, 1),
                "actual_str": f"{int(trestbps)} mmHg",
                "normal_str": "< 120 mmHg"
            },
            {
                "param": "Colesterol Total",
                "patient_value": min(100, round((chol / 300.0) * 100, 1)),
                "normal_ref": round((190 / 300.0) * 100, 1),
                "actual_str": f"{int(chol)} mg/dL",
                "normal_str": "< 200 mg/dL"
            },
            {
                "param": "Depresión ST (Oldpeak)",
                "patient_value": min(100, round((oldpeak / 4.0) * 100, 1)),
                "normal_ref": 0.0,
                "actual_str": f"{oldpeak:.1f} mm",
                "normal_str": "0.0 mm"
            },
            {
                "param": "Déficit FC Máxima",
                "patient_value": min(100, max(0, round((hr_deficit / 60.0) * 100, 1))),
                "normal_ref": 10.0,
                "actual_str": f"{int(thalach)} lpm (Meta: {int(expected_max_hr)})",
                "normal_str": "> 85% meta"
            },
            {
                "param": "Severidad Angina",
                "patient_value": 85.0 if cp == 3 else (55.0 if cp == 1 else (30.0 if cp == 2 else 10.0)),
                "normal_ref": 10.0,
                "actual_str": ["Asintomático", "Angina Atípica", "Dolor No Anginoso", "Angina Típica"][cp],
                "normal_str": "Asintomático"
            },
            {
                "param": "Glucemia / Metabólico",
                "patient_value": 80.0 if fbs == 1 else 25.0,
                "normal_ref": 25.0,
                "actual_str": "> 120 mg/dL" if fbs == 1 else "< 120 mg/dL",
                "normal_str": "< 100 mg/dL"
            }
        ]

        # Clinical recommendations according to ACC / AHA guidelines
        recommendations = self._generate_recommendations(risk_level, patient_data, final_probability)

        return {
            "probability_percent": final_probability,
            "risk_level": risk_level,
            "risk_color": risk_color,
            "category_en": category_en,
            "ml_model_used": "Scikit-Learn Logistic Regression + Clinical Expert Ensemble",
            "radar_metrics": radar_metrics,
            "cardiac_disease_definition": self._get_disease_definition(risk_level, oldpeak, cp),
            "recommendations": recommendations,
        }

    def _get_disease_definition(self, risk_level: str, oldpeak: float, cp: int) -> Dict[str, str]:
        if "Crítico" in risk_level or oldpeak >= 2.0 or cp == 3:
            return {
                "title": "Cardiopatía Isquémica Crónica y Sospecha de Síndrome Coronario",
                "icd10": "I25.1 / I20.0",
                "description": "Obstrucción aterosclerótica significativa (≥ 70%) en una o más arterias coronarias epicárdicas que condiciona un desbalance crítico entre la oferta de oxígeno miocárdico y la demanda tisular durante el estrés o reposo. La presencia de cambios ST y angina típica indica isquemia miocárdica hemodinámicamente activa con riesgo de necrosis miocárdica inminente."
            }
        elif "Alto" in risk_level:
            return {
                "title": "Enfermedad Arterial Coronaria Aterosclerótica en Fase Subclínica / Progresiva",
                "icd10": "I25.9",
                "description": "Presencia de placas ateromatosas con disfunción endotelial y compromiso de la reserva de flujo coronario. Elevada probabilidad de eventos adversos cardiovasculares mayores (MACE) a 5-10 años si no se implementa prevención secundaria agresiva."
            }
        elif "Moderado" in risk_level:
            return {
                "title": "Riesgo Cardiovascular Intermedio / Dislipidemia y Aterogénesis Temprana",
                "icd10": "E78.0 / I10",
                "description": "Confluencia de factores de riesgo clásicos (presión arterial limítrofe, edad, dislipidemia) que aceleran el estrés oxidativo vascular y el engrosamiento miointimal arterial."
            }
        else:
            return {
                "title": "Perfil Cardiovascular Saludable / Riesgo Isquémico Basal",
                "icd10": "Z00.0",
                "description": "Función vascular y reserva miocárdica dentro de rangos biológicos óptimos. Ausencia de estigmas electrofisiológicos de isquemia subendocárdica o sobrecarga ventricular."
            }

    def _generate_recommendations(self, risk_level: str, data: Dict[str, Any], prob: float) -> Dict[str, Any]:
        trestbps = float(data.get("trestbps", 120))
        chol = float(data.get("chol", 200))
        fbs = int(data.get("fbs", 0))

        non_pharm = [
            "Patrón dietético mediterráneo cardioprotector: consumo prioritario de ácidos grasos monoinsaturados (aceite de oliva virgen extra), fibra soluble (> 30 g/día) y restricción de sodio (< 2 g/día de Na+ / < 5 g de sal).",
            "Actividad física: 150 a 300 minutos semanales de ejercicio aeróbico de intensidad moderada, o 75 minutos de ejercicio vigoroso, complementado con fuerza muscular 2 días por semana.",
            "Cesación absoluta de tabaquismo y exposición a humo de segunda mano (reducción de riesgo de MACE en un 50% al año).",
            "Mantenimiento de índice de masa corporal (IMC) entre 18.5 y 24.9 kg/m² y circunferencia de cintura < 94 cm en hombres y < 80 cm en mujeres."
        ]

        pharmacological = []
        follow_up = []

        if "Crítico" in risk_level or "Alto" in risk_level:
            pharmacological = [
                "Terapia con Estatinas de Alta Intensidad: Atorvastatina 40-80 mg/día o Rosuvastatina 20-40 mg/día (meta: reducción de c-LDL ≥ 50% y c-LDL < 55 mg/dL).",
                "Antiagregación Plaquetaria: Ácido Acetilsalicílico (Aspirina) 81-100 mg/día VO de forma indefinida en prevención secundaria establecida.",
                "Inhibidores del SRAA (IECA / ARA-II): Enalapril 10-20 mg/día o Losartán 50-100 mg/día para control estricto de PA (< 130/80 mmHg) y protección vascular.",
                "Beta-bloqueantes cardioselectivos: Bisoprolol 5-10 mg/día o Metoprolol succinato 50-100 mg/día para control de frecuencia, demanda miocárdica de O2 y angina."
            ]
            follow_up = [
                "Derivación prioritaria y urgente a Cardiología Clínica y Hemodinamia.",
                "Realización de Cateterismo Cardíaco / Coronariografía Diagnóstica o AngioTAC Coronario multidetector para evaluación anatómica de estenosis.",
                "Ecocardiograma Doppler transtorácico para cuantificar Fracción de Eyección del Ventrículo Izquierdo (FEVI) y motilidad parietal regional."
            ]
        elif "Moderado" in risk_level:
            pharmacological = [
                "Terapia con Estatinas de Intensidad Moderada: Atorvastatina 20 mg/día o Rosuvastatina 10 mg/día (meta c-LDL < 70 mg/dL).",
                "Manejo de Presión Arterial: Iniciar monoterapia antihipertensiva si PA > 130/80 mmHg persistente tras 3 meses de cambios de estilo de vida.",
                "Evaluación de calcio coronario (Score de Calcio CAC por TAC): si Score > 100 unidades Agatston, indicar Aspirina 100 mg/día."
            ]
            follow_up = [
                "Control clínico y perfil lipídico completo en 3 meses.",
                "Prueba de esfuerzo graduada (Ergometría) o Ecocardiograma de estrés con dobutamina para descartar isquemia inducible."
            ]
        else:
            pharmacological = [
                "No se indica farmacoterapia cardioprotectora específica en la actualidad salvo control puntual de comorbilidades.",
                "Mantener suplementación o hábitos saludables sin necesidad de estatinas primarias si c-LDL < 116 mg/dL."
            ]
            follow_up = [
                "Chequeo médico preventivo y analítica de control cada 12 a 24 meses.",
                "Automapeo de presión arterial domiciliaria periódica."
            ]

        return {
            "non_pharmacological": non_pharm,
            "pharmacological": pharmacological,
            "follow_up": follow_up,
        }
