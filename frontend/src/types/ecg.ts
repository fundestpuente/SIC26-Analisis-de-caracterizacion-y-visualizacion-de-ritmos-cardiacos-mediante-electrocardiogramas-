export type ActiveModule = 'learning' | 'prediction' | 'game';

export type GridMode = 'paper' | 'digital';
export type DisplayMode = 'dynamic' | 'static';

export interface CardiacRhythm {
  id: string;
  name: string;
  name_en: string;
  category: string;
  category_es: string;
  heart_rate_bpm: number;
  hr_range: string;
  regularity: string;
  p_wave: string;
  pr_interval_ms: number;
  pr_interval_range: string;
  qrs_duration_ms: number;
  qrs_duration_range: string;
  qt_qtc_ms: string;
  st_segment: string;
  t_wave: string;
  electrophysiology: string;
  etiology: string;
  clinical_presentation: string;
  differential_diagnosis: string;
  treatment: string;
}

export interface ECGStripResponse {
  rhythm_id: string;
  rhythm_name?: string;
  category?: string;
  duration_seconds: number;
  sampling_rate: number;
  times: number[];
  voltages: number[];
  r_peak_indices: number[];
  heart_rate_bpm: number;
  lead: string;
}

export interface PatientRiskInput {
  age: number;
  sex: number;
  cp: number;
  trestbps: number;
  chol: number;
  fbs: number;
  restecg: number;
  thalach: number;
  exang: number;
  oldpeak: number;
  slope: number;
}

export interface RadarMetric {
  param: string;
  patient_value: number;
  normal_ref: number;
  actual_str: string;
  normal_str: string;
}

export interface DiseaseDefinition {
  title: string;
  icd10: string;
  description: string;
}

export interface MedicalRecommendations {
  non_pharmacological: string[];
  pharmacological: string[];
  follow_up: string[];
}

export interface PredictionResult {
  probability_percent: number;
  risk_level: string;
  risk_color: 'emerald' | 'blue' | 'amber' | 'red';
  category_en: string;
  ml_model_used: string;
  radar_metrics: RadarMetric[];
  cardiac_disease_definition: DiseaseDefinition;
  recommendations: MedicalRecommendations;
}

export interface GameChallenge {
  challenge_id: string;
  rhythm_id?: string;
  duration_seconds: number;
  sampling_rate: number;
  times: number[];
  voltages: number[];
  r_peak_indices: number[];
  heart_rate_bpm: number;
  lead: string;
}

export interface KeyCriteria {
  heart_rate: string;
  regularity: string;
  p_wave: string;
  pr_interval: string;
  qrs_duration: string;
  electrophysiology: string;
  treatment: string;
}

export interface GameVerification {
  is_correct: boolean;
  correct_id: string;
  correct_name: string;
  correct_name_en: string;
  category: string;
  feedback: string;
  key_criteria: KeyCriteria;
  prep_rhythm_id: string;
}
