import os
import json
import random
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Any, List

from app.core.ecg_synthesizer import ECGSynthesizer

router = APIRouter()
synthesizer = ECGSynthesizer(sampling_rate=250)

def _load_rhythms() -> List[Dict[str, Any]]:
    curr_dir = os.path.dirname(os.path.abspath(__file__))
    catalog_path = os.path.join(curr_dir, "..", "data", "rhythms_catalog.json")
    with open(catalog_path, "r", encoding="utf-8") as f:
        return json.load(f)

class AnswerSubmission(BaseModel):
    rhythm_id: str = Field(..., description="ID del ritmo que se estaba mostrando")
    selected_id: str = Field(..., description="ID del ritmo seleccionado por el usuario")

@router.get("/game/challenge")
def get_random_challenge():
    """
    SkillStat style challenge generator:
    Returns synthesized strip of an unidentified rhythm alongside the 5 categories of 27 rhythms.
    """
    rhythms = _load_rhythms()
    target_rhythm = random.choice(rhythms)
    strip_data = synthesizer.synthesize_strip(rhythm_id=target_rhythm["id"], duration_sec=6.0)

    # Clean stripped representation for fair blind identification
    # We do NOT return the rhythm name in strip_data
    return {
        "challenge_id": target_rhythm["id"],
        "duration_seconds": strip_data["duration_seconds"],
        "sampling_rate": strip_data["sampling_rate"],
        "times": strip_data["times"],
        "voltages": strip_data["voltages"],
        "r_peak_indices": strip_data["r_peak_indices"],
        "heart_rate_bpm": strip_data["heart_rate_bpm"],
        "lead": "II"
    }

@router.post("/game/verify")
def verify_answer(sub: AnswerSubmission) -> Dict[str, Any]:
    """
    Validates user diagnosis, provides immediate pedagogical feedback,
    highlights the diagnostic electrophysiological criteria, and gives a direct link to PREP mode.
    """
    rhythms = _load_rhythms()
    correct_rhythm = next((r for r in rhythms if r["id"] == sub.rhythm_id), None)
    if not correct_rhythm:
        raise HTTPException(status_code=404, detail="Rhythm ID not found in database.")

    is_correct = (sub.rhythm_id == sub.selected_id)
    selected_rhythm = next((r for r in rhythms if r["id"] == sub.selected_id), None)

    if is_correct:
        feedback = f"¡Excelente diagnóstico electrofisiológico! Has identificado correctamente: {correct_rhythm['name']} ({correct_rhythm['name_en']})."
    else:
        selected_name = selected_rhythm['name'] if selected_rhythm else sub.selected_id
        feedback = f"Diagnóstico incorrecto. Seleccionaste '{selected_name}', pero el trazado corresponde a: {correct_rhythm['name']}."

    return {
        "is_correct": is_correct,
        "correct_id": correct_rhythm["id"],
        "correct_name": correct_rhythm["name"],
        "correct_name_en": correct_rhythm["name_en"],
        "category": correct_rhythm["category_es"],
        "feedback": feedback,
        "key_criteria": {
            "heart_rate": f"Frecuencia cardíaca: {correct_rhythm['heart_rate_bpm']} lpm ({correct_rhythm['hr_range']})",
            "regularity": f"Regularidad: {correct_rhythm['regularity']}",
            "p_wave": f"Onda P: {correct_rhythm['p_wave']}",
            "pr_interval": f"Intervalo PR: {correct_rhythm['pr_interval_ms']} ms ({correct_rhythm['pr_interval_range']})",
            "qrs_duration": f"Complejo QRS: {correct_rhythm['qrs_duration_ms']} ms ({correct_rhythm['qrs_duration_range']})",
            "electrophysiology": correct_rhythm["electrophysiology"],
            "treatment": correct_rhythm["treatment"],
        },
        "prep_rhythm_id": correct_rhythm["id"]
    }
