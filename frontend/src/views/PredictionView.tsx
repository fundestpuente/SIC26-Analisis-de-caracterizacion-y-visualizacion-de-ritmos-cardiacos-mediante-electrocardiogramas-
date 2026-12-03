import React, { useState, useEffect } from 'react';
import { PatientRiskInput, PredictionResult, RadarMetric } from '../types/ecg';
import { apiService } from '../services/api';
import { Badge } from '../components/common/Badge';
import {
  BrainCircuit,
  Activity,
  HeartPulse,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  Pill,
  ShieldCheck,
  TrendingUp,
  FileText,
  UserCheck,
  RotateCcw
} from 'lucide-react';

const DEFAULT_PATIENT: PatientRiskInput = {
  age: 55,
  sex: 1, // Male
  cp: 1, // Atypical
  trestbps: 135,
  chol: 230,
  fbs: 0,
  restecg: 1,
  thalach: 145,
  exang: 0,
  oldpeak: 1.2,
  slope: 1, // Flat
};

export const PredictionView: React.FC = () => {
  const [patient, setPatient] = useState<PatientRiskInput>(DEFAULT_PATIENT);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const calculateRisk = async (data: PatientRiskInput) => {
    setLoading(true);
    try {
      const res = await apiService.predictCardiacRisk(data);
      setPrediction(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculateRisk(DEFAULT_PATIENT);
  }, []);

  const handleChange = (field: keyof PatientRiskInput, value: number) => {
    const updated = { ...patient, [field]: value };
    setPatient(updated);
    calculateRisk(updated);
  };

  // Clinical preset loaders
  const loadPreset = (presetType: 'low' | 'mod' | 'high') => {
    let preset: PatientRiskInput;
    if (presetType === 'low') {
      preset = {
        age: 32,
        sex: 0,
        cp: 0,
        trestbps: 115,
        chol: 175,
        fbs: 0,
        restecg: 0,
        thalach: 178,
        exang: 0,
        oldpeak: 0.0,
        slope: 2,
      };
    } else if (presetType === 'mod') {
      preset = {
        age: 54,
        sex: 1,
        cp: 2,
        trestbps: 142,
        chol: 245,
        fbs: 1,
        restecg: 1,
        thalach: 142,
        exang: 0,
        oldpeak: 1.4,
        slope: 1,
      };
    } else {
      preset = {
        age: 67,
        sex: 1,
        cp: 3,
        trestbps: 168,
        chol: 295,
        fbs: 1,
        restecg: 2,
        thalach: 108,
        exang: 1,
        oldpeak: 3.4,
        slope: 0,
      };
    }
    setPatient(preset);
    calculateRisk(preset);
  };

  // Helper for Radar Chart SVG rendering
  const renderRadarChart = () => {
    if (!prediction || !prediction.radar_metrics) return null;
    const metrics = prediction.radar_metrics;
    const totalSides = metrics.length;
    const size = 300;
    const center = size / 2;
    const radius = 105;

    // Coordinate calculator
    const getCoordinates = (index: number, valuePct: number) => {
      const angle = (Math.PI * 2 / totalSides) * index - Math.PI / 2;
      const r = (valuePct / 100) * radius;
      return {
        x: center + r * Math.cos(angle),
        y: center + r * Math.sin(angle),
      };
    };

    // Build SVG polygons
    const patientPoints = metrics
      .map((m: RadarMetric, i: number) => {
        const { x, y } = getCoordinates(i, m.patient_value);
        return `${x},${y}`;
      })
      .join(' ');

    const normalPoints = metrics
      .map((m: RadarMetric, i: number) => {
        const { x, y } = getCoordinates(i, m.normal_ref);
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg width={size} height={size} className="mx-auto block select-none">
        {/* Background concentric reference webs (25%, 50%, 75%, 100%) */}
        {[0.25, 0.5, 0.75, 1.0].map((step: number, idx: number) => {
          const webPoints = Array.from({ length: totalSides })
            .map((_: unknown, i: number) => {
              const { x, y } = getCoordinates(i, step * 100);
              return `${x},${y}`;
            })
            .join(' ');
          return (
            <polygon
              key={idx}
              points={webPoints}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis spokes */}
        {metrics.map((_: RadarMetric, i: number) => {
          const { x, y } = getCoordinates(i, 100);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {/* Normal Reference Area (Green dashed) */}
        <polygon
          points={normalPoints}
          fill="rgba(16, 185, 129, 0.12)"
          stroke="#10B981"
          strokeWidth="1.8"
          strokeDasharray="3 2"
        />

        {/* Patient Area (Blue/Amber/Red filled) */}
        <polygon
          points={patientPoints}
          fill={
            prediction.risk_color === 'red'
              ? 'rgba(239, 68, 68, 0.25)'
              : prediction.risk_color === 'amber'
              ? 'rgba(245, 158, 11, 0.25)'
              : 'rgba(2, 132, 199, 0.25)'
          }
          stroke={
            prediction.risk_color === 'red'
              ? '#DC2626'
              : prediction.risk_color === 'amber'
              ? '#D97706'
              : '#0284C7'
          }
          strokeWidth="2.2"
        />

        {/* Data points */}
        {metrics.map((m: RadarMetric, i: number) => {
          const { x, y } = getCoordinates(i, m.patient_value);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.5"
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          );
        })}

        {/* Axis Labels */}
        {metrics.map((m: RadarMetric, i: number) => {
          const angle = (Math.PI * 2 / totalSides) * i - Math.PI / 2;
          const labelR = radius + 24;
          const lx = center + labelR * Math.cos(angle);
          const ly = center + labelR * Math.sin(angle);
          return (
            <text
              key={i}
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[9px] font-sans fill-slate-600 font-medium"
            >
              {m.param}
            </text>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-clinical-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-indigo-100 text-indigo-800">
              <BrainCircuit className="w-4 h-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Ventana 2: Heart Disease Prediction & Estratificación Clínica
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Algoritmo de predicción coronaria basado en el dataset UCI Cleveland (10 parámetros clínicos) y guías de la ACC / AHA.
          </p>
        </div>

        {/* Case Presets Quick Buttons */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium mr-1 hidden sm:inline">Casos Guía:</span>
          <button
            onClick={() => loadPreset('low')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
          >
            Caso 1: Bajo
          </button>
          <button
            onClick={() => loadPreset('mod')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors"
          >
            Caso 2: Moderado
          </button>
          <button
            onClick={() => loadPreset('high')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors"
          >
            Caso 3: Crítico
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form with 10 Clinical Parameters (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-clinical-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Parámetros Clínicos del Paciente
            </h2>
            <button
              onClick={() => { setPatient(DEFAULT_PATIENT); calculateRisk(DEFAULT_PATIENT); }}
              className="text-slate-400 hover:text-slate-600 p-1"
              title="Restablecer valores"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* Age & Sex */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  1. Edad (Años): <span className="font-mono text-sky-700">{patient.age}</span>
                </label>
                <input
                  type="range"
                  min="20"
                  max="85"
                  value={patient.age}
                  onChange={(e) => handleChange('age', parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">2. Sexo Biológico</label>
                <select
                  value={patient.sex}
                  onChange={(e) => handleChange('sex', parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value={1}>Masculino</option>
                  <option value={0}>Femenino</option>
                </select>
              </div>
            </div>

            {/* Chest Pain Type */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                3. Tipo de Dolor Torácico (Chest Pain)
              </label>
              <select
                value={patient.cp}
                onChange={(e) => handleChange('cp', parseInt(e.target.value))}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value={0}>0: Asintomático</option>
                <option value={1}>1: Angina Atípica</option>
                <option value={2}>2: Dolor No Anginoso</option>
                <option value={3}>3: Angina Típica Opresiva</option>
              </select>
            </div>

            {/* Resting Blood Pressure & Cholesterol */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  4. Presión Sistólica: <span className="font-mono text-sky-700">{patient.trestbps} mmHg</span>
                </label>
                <input
                  type="range"
                  min="90"
                  max="200"
                  value={patient.trestbps}
                  onChange={(e) => handleChange('trestbps', parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  5. Colesterol: <span className="font-mono text-sky-700">{patient.chol} mg/dL</span>
                </label>
                <input
                  type="range"
                  min="130"
                  max="450"
                  value={patient.chol}
                  onChange={(e) => handleChange('chol', parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                />
              </div>
            </div>

            {/* Fasting Blood Sugar & Resting ECG */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">6. Glucemia en Ayunas</label>
                <select
                  value={patient.fbs}
                  onChange={(e) => handleChange('fbs', parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value={0}>Normal (≤ 120 mg/dL)</option>
                  <option value={1}>Elevada (&gt; 120 mg/dL)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">7. ECG en Reposo</label>
                <select
                  value={patient.restecg}
                  onChange={(e) => handleChange('restecg', parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value={0}>0: Normal</option>
                  <option value={1}>1: Alteración onda ST-T</option>
                  <option value={2}>2: Hipertrofia Ventr. Izq.</option>
                </select>
              </div>
            </div>

            {/* Max Heart Rate & Angina Induced by Exercise */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  8. FC Máx Alcanzada: <span className="font-mono text-sky-700">{patient.thalach} lpm</span>
                </label>
                <input
                  type="range"
                  min="70"
                  max="210"
                  value={patient.thalach}
                  onChange={(e) => handleChange('thalach', parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">9. Angina al Esfuerzo</label>
                <select
                  value={patient.exang}
                  onChange={(e) => handleChange('exang', parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value={0}>No inducida (0)</option>
                  <option value={1}>Sí inducida (1)</option>
                </select>
              </div>
            </div>

            {/* Oldpeak ST Depression & Slope */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  10. Depresión ST: <span className="font-mono text-sky-700">{patient.oldpeak.toFixed(1)} mm</span>
                </label>
                <input
                  type="range"
                  min="0.0"
                  max="6.0"
                  step="0.1"
                  value={patient.oldpeak}
                  onChange={(e) => handleChange('oldpeak', parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">11. Pendiente ST</label>
                <select
                  value={patient.slope}
                  onChange={(e) => handleChange('slope', parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value={2}>Ascendente (Mejor)</option>
                  <option value={1}>Plana (Intermedia)</option>
                  <option value={0}>Descendente (Grave)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Risk Assessment, Radar Chart & Indications (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {prediction && (
            <>
              {/* Risk Gauge & Stratification Card */}
              <div className="bg-white rounded-xl border border-clinical-200 shadow-sm p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Resultado de Predicción Algorítmica
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-3xl font-extrabold font-mono text-slate-900">
                        {prediction.probability_percent.toFixed(1)}%
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        Probabilidad de Enfermedad Arterial Coronaria
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant={
                      prediction.risk_color === 'red'
                        ? 'red'
                        : prediction.risk_color === 'amber'
                        ? 'amber'
                        : prediction.risk_color === 'blue'
                        ? 'blue'
                        : 'emerald'
                    }
                    size="md"
                  >
                    {prediction.risk_level}
                  </Badge>
                </div>

                {/* Progress bar visualizer */}
                <div className="mt-3">
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        prediction.probability_percent >= 75
                          ? 'bg-rose-600'
                          : prediction.probability_percent >= 50
                          ? 'bg-amber-500'
                          : prediction.probability_percent >= 20
                          ? 'bg-sky-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(5, prediction.probability_percent))}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                    <span>0% (Bajo)</span>
                    <span>20% (Moderado)</span>
                    <span>50% (Alto)</span>
                    <span>75%+ (Crítico)</span>
                  </div>
                </div>
              </div>

              {/* Spider Radar Chart & Disease Definition */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Radar Chart (6 cols) */}
                <div className="md:col-span-6 bg-white rounded-xl border border-clinical-200 shadow-sm p-4 flex flex-col items-center justify-center">
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">
                      Gráfico Radar de Factores
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 font-medium">
                      --- Normal Ref
                    </span>
                  </div>
                  {renderRadarChart()}
                  <div className="mt-2 text-[10px] text-slate-400 text-center">
                    Comparación vs. umbrales fisiológicos de seguridad
                  </div>
                </div>

                {/* Disease Definition (6 cols) */}
                <div className="md:col-span-6 bg-white rounded-xl border border-clinical-200 shadow-sm p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 mb-2">
                      <FileText className="w-4 h-4 text-sky-600" />
                      <span>{prediction.cardiac_disease_definition.title}</span>
                    </div>
                    <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 mb-2">
                      CIE-10: {prediction.cardiac_disease_definition.icd10}
                    </span>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {prediction.cardiac_disease_definition.description}
                    </p>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-400 font-mono">
                    Modelo: {prediction.ml_model_used}
                  </div>
                </div>
              </div>

              {/* Clinical Recommendations & Medical Indications */}
              <div className="bg-white rounded-xl border border-clinical-200 shadow-sm p-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                  Recomendaciones de Control & Manejo Médico (AHA/ACC)
                </h3>

                {/* Non-Pharmacological */}
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Medidas No Farmacológicas y Cambios de Estilo de Vida:</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600 pl-6 list-disc">
                    {prediction.recommendations.non_pharmacological.map((item: string, idx: number) => (
                      <li key={idx} className="leading-relaxed">{item}</li>
                    ))}
                  </ul>
                </div>

                {/* Pharmacological */}
                {prediction.recommendations.pharmacological.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-2">
                      <Pill className="w-4 h-4 text-sky-600" />
                      <span>Tratamiento Farmacológico Orientativo:</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-600 pl-6 list-disc">
                      {prediction.recommendations.pharmacological.map((item: string, idx: number) => (
                        <li key={idx} className="leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Follow Up */}
                {prediction.recommendations.follow_up.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-2">
                      <Stethoscope className="w-4 h-4 text-indigo-600" />
                      <span>Protocolo de Seguimiento y Derivación:</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-600 pl-6 list-disc">
                      {prediction.recommendations.follow_up.map((item: string, idx: number) => (
                        <li key={idx} className="leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
