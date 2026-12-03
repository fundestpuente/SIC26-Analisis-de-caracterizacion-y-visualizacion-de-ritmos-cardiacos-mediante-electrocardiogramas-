"""
FastAPI Server Entrypoint: ECG Signal Simulation System
Biomedical Engineering & Electrophysiology - Yachay Tech
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes_rhythms import router as rhythms_router
from app.api.routes_prediction import router as prediction_router
from app.api.routes_game import router as game_router

app = FastAPI(
    title="ECG Signal Simulation & Cardiac Disease Risk API",
    description="Enterprise Electrophysiology Simulator and Heart Disease Predictor (27 Lead II Rhythms, UCI Cleveland ML, SkillStat 6-Second Challenge)",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration for development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API v1 routes
app.include_router(rhythms_router, prefix="/api/v1", tags=["Electrophysiology & Rhythms"])
app.include_router(prediction_router, prefix="/api/v1", tags=["Heart Disease Prediction"])
app.include_router(game_router, prefix="/api/v1", tags=["SkillStat Game Challenge"])

@app.get("/")
def root():
    return {
        "status": "online",
        "service": "ECG Signal Simulation & Cardiac Electrophysiology API",
        "version": "1.0.0",
        "institution": "Yachay Tech University - Biomedical Engineering",
        "docs": "/docs",
        "modules": {
            "window_1": "/api/v1/rhythms",
            "window_2": "/api/v1/predict",
            "window_3": "/api/v1/game/challenge"
        }
    }

@app.get("/api/v1/health")
def health_check():
    return {"status": "healthy", "service": "ecg-simulation-backend"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
