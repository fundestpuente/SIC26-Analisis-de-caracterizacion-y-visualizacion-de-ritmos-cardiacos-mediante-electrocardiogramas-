import pytest
from fastapi.testclient import TestClient
import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.core.ecg_synthesizer import ECGSynthesizer
from app.core.ml_classifier import HeartDiseasePredictor

client = TestClient(app)

def test_health_check():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "service": "ecg-simulation-backend"}

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "modules" in data
    assert data["institution"] == "Yachay Tech University - Biomedical Engineering"

def test_get_all_rhythms():
    response = client.get("/api/v1/rhythms")
    assert response.status_code == 200
    rhythms = response.json()
    # Exactly 27 SkillStat rhythms (+ asystole = 28 total available)
    assert len(rhythms) >= 27

    # Verify mandatory medical fields
    required_fields = ["id", "name", "name_en", "category", "category_es", "heart_rate_bpm", "electrophysiology", "treatment"]
    for r in rhythms:
        for f in required_fields:
            assert f in r, f"Field '{f}' missing in rhythm {r.get('id')}"

def test_get_specific_rhythm():
    response = client.get("/api/v1/rhythms/nsr")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Ritmo Sinusal Normal"
    assert data["heart_rate_bpm"] == 72

    # Test 404 for non-existent
    bad_res = client.get("/api/v1/rhythms/non_existent_rhythm")
    assert bad_res.status_code == 404

def test_ecg_simulation_nsr():
    response = client.get("/api/v1/simulate/nsr?duration=6.0")
    assert response.status_code == 200
    data = response.json()
    assert data["rhythm_id"] == "nsr"
    assert data["duration_seconds"] == 6.0
    assert data["sampling_rate"] == 250
    assert len(data["times"]) == len(data["voltages"])
    assert len(data["times"]) > 1000
    assert len(data["r_peak_indices"]) >= 5
    assert 60 <= data["heart_rate_bpm"] <= 85

def test_ecg_simulation_vfib():
    response = client.get("/api/v1/simulate/ventricular_fibrillation?duration=6.0")
    assert response.status_code == 200
    data = response.json()
    assert data["rhythm_id"] == "ventricular_fibrillation"
    assert len(data["voltages"]) > 1000
    # VFib has no discrete R-peaks
    assert len(data["r_peak_indices"]) == 0

def test_ecg_simulation_asystole():
    response = client.get("/api/v1/simulate/asystole?duration=6.0")
    assert response.status_code == 200
    data = response.json()
    assert data["heart_rate_bpm"] == 0
    assert len(data["r_peak_indices"]) == 0

def test_prediction_low_risk_patient():
    payload = {
        "age": 28,
        "sex": 0,
        "cp": 0,
        "trestbps": 115,
        "chol": 170,
        "fbs": 0,
        "restecg": 0,
        "thalach": 175,
        "exang": 0,
        "oldpeak": 0.0,
        "slope": 2
    }
    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "probability_percent" in data
    assert data["probability_percent"] < 30.0
    assert "Bajo" in data["risk_level"] or "Moderado" in data["risk_level"]
    assert len(data["radar_metrics"]) == 6
    assert "recommendations" in data
    assert len(data["recommendations"]["non_pharmacological"]) > 0

def test_prediction_high_risk_patient():
    payload = {
        "age": 68,
        "sex": 1,
        "cp": 3,  # Typical angina
        "trestbps": 165,
        "chol": 295,
        "fbs": 1,
        "restecg": 2,  # LVH
        "thalach": 110,
        "exang": 1,
        "oldpeak": 3.2,
        "slope": 0  # Downsloping
    }
    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["probability_percent"] >= 70.0
    assert "Alto" in data["risk_level"] or "Crítico" in data["risk_level"]
    assert len(data["recommendations"]["pharmacological"]) > 0
    assert len(data["recommendations"]["follow_up"]) > 0

def test_game_challenge_generation():
    response = client.get("/api/v1/game/challenge")
    assert response.status_code == 200
    data = response.json()
    assert "challenge_id" in data
    assert "times" in data
    assert "voltages" in data
    assert "r_peak_indices" in data
    assert len(data["voltages"]) > 1000

def test_game_verification():
    # Correct answer submission
    payload_correct = {
        "rhythm_id": "atrial_fibrillation",
        "selected_id": "atrial_fibrillation"
    }
    res_correct = client.post("/api/v1/game/verify", json=payload_correct)
    assert res_correct.status_code == 200
    data_correct = res_correct.json()
    assert data_correct["is_correct"] is True
    assert "Fibrilación Auricular" in data_correct["correct_name"]
    assert "key_criteria" in data_correct

    # Incorrect answer submission
    payload_incorrect = {
        "rhythm_id": "ventricular_tachycardia",
        "selected_id": "nsr"
    }
    res_incorrect = client.post("/api/v1/game/verify", json=payload_incorrect)
    assert res_incorrect.status_code == 200
    data_incorrect = res_incorrect.json()
    assert data_incorrect["is_correct"] is False
    assert data_incorrect["correct_id"] == "ventricular_tachycardia"
    assert data_incorrect["prep_rhythm_id"] == "ventricular_tachycardia"
