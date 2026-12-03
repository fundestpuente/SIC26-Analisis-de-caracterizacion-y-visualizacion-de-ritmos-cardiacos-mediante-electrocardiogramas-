from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Dict, Any

from app.core.ml_classifier import HeartDiseasePredictor

router = APIRouter()
predictor = HeartDiseasePredictor()

class PatientRiskInput(BaseModel):
    age: float = Field(..., ge=18, le=100, description="Edad del paciente en años")
    sex: int = Field(..., ge=0, le=1, description="Sexo biológico (1: Masculino, 0: Femenino)")
    cp: int = Field(..., ge=0, le=3, description="Tipo de dolor torácico (0: Asintomático, 1: Atípico, 2: No anginoso, 3: Angina típica)")
    trestbps: float = Field(..., ge=70, le=260, description="Presión arterial sistólica en reposo (mm Hg)")
    chol: float = Field(..., ge=80, le=700, description="Colesterol sérico total (mg/dL)")
    fbs: int = Field(0, ge=0, le=1, description="Glucemia en ayunas > 120 mg/dL (1: Sí, 0: No)")
    restecg: int = Field(0, ge=0, le=2, description="Hallazgo ECG reposo (0: Normal, 1: Anomalía onda ST-T, 2: Hipertrofia Ventricular Izquierda)")
    thalach: float = Field(..., ge=50, le=240, description="Frecuencia cardíaca máxima alcanzada (lpm)")
    exang: int = Field(0, ge=0, le=1, description="Angina inducida por esfuerzo (1: Sí, 0: No)")
    oldpeak: float = Field(..., ge=0.0, le=8.0, description="Depresión del segmento ST por ejercicio (Oldpeak en mm)")
    slope: int = Field(1, ge=0, le=2, description="Pendiente del ST en esfuerzo (0: Descendente, 1: Plana, 2: Ascendente)")

@router.post("/predict")
def predict_cardiac_risk(patient: PatientRiskInput) -> Dict[str, Any]:
    """
    Computes Coronary Artery Disease risk using machine learning model
    and calibrated clinical cardiology expert heuristics.
    """
    result = predictor.predict(patient.model_dump())
    return result
