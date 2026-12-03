import os
import json
from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional

from app.core.ecg_synthesizer import ECGSynthesizer

router = APIRouter()
synthesizer = ECGSynthesizer(sampling_rate=250)

def _load_rhythms() -> List[Dict[str, Any]]:
    curr_dir = os.path.dirname(os.path.abspath(__file__))
    catalog_path = os.path.join(curr_dir, "..", "data", "rhythms_catalog.json")
    if not os.path.exists(catalog_path):
        raise HTTPException(status_code=500, detail="Rhythms catalog database not found.")
    with open(catalog_path, "r", encoding="utf-8") as f:
        return json.load(f)

@router.get("/rhythms", response_model=List[Dict[str, Any]])
def get_all_rhythms(category: Optional[str] = None):
    """Retrieve full catalog of 27 cardiac rhythms (Lead II) with electrophysiological profiles."""
    rhythms = _load_rhythms()
    if category:
        return [r for r in rhythms if r["category"].lower() == category.lower() or r["category_es"].lower() == category.lower()]
    return rhythms

@router.get("/rhythms/{rhythm_id}")
def get_rhythm_by_id(rhythm_id: str):
    """Retrieve in-depth clinical data for a specific rhythm."""
    rhythms = _load_rhythms()
    match = next((r for r in rhythms if r["id"] == rhythm_id), None)
    if not match:
        raise HTTPException(status_code=404, detail=f"Rhythm '{rhythm_id}' not found.")
    return match

@router.get("/simulate/{rhythm_id}")
def simulate_ecg_signal(rhythm_id: str, duration: float = Query(6.0, ge=1.0, le=30.0)):
    """
    Synthesize high-fidelity Lead II electrocardiographic time series signal
    with R-peak markers and timing metadata.
    """
    rhythms = _load_rhythms()
    match = next((r for r in rhythms if r["id"] == rhythm_id), None)
    if not match:
        raise HTTPException(status_code=404, detail=f"Rhythm '{rhythm_id}' not found.")

    strip_data = synthesizer.synthesize_strip(rhythm_id=rhythm_id, duration_sec=duration)
    strip_data["rhythm_name"] = match["name"]
    strip_data["category"] = match["category_es"]
    return strip_data
