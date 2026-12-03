import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CardiacRhythm, DisplayMode, GridMode, ECGStripResponse } from '../types/ecg';
import { RHYTHMS_CATALOG, RHYTHM_CATEGORIES } from '../data/rhythmsData';
import { apiService } from '../services/api';
import { DynamicECGCanvas } from '../components/ecg/DynamicECGCanvas';
import { StaticECGCanvas } from '../components/ecg/StaticECGCanvas';
import { CaliperTool } from '../components/ecg/CaliperTool';
import { TelemetryBar } from '../components/layout/TelemetryBar';
import { Badge } from '../components/common/Badge';
import {
  Activity,
  HeartPulse,
  Stethoscope,
  Pill,
  BookOpen,
  Search,
  CheckCircle2,
  Info,
  Clock,
  Layers,
  ChevronRight
} from 'lucide-react';

interface LearningViewProps {
  initialRhythmId?: string;
}

export const LearningView: React.FC<LearningViewProps> = ({ initialRhythmId = 'nsr' }) => {
  const [selectedRhythmId, setSelectedRhythmId] = useState<string>(initialRhythmId);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('dynamic');
  const [gridMode, setGridMode] = useState<GridMode>('paper');
  const [caliperActive, setCaliperActive] = useState<boolean>(false);
  const [stripData, setStripData] = useState<ECGStripResponse | null>(null);
  const [isPulsing, setIsPulsing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'params' | 'physio' | 'treatment'>('params');
  const [monitorWidth, setMonitorWidth] = useState<number>(760);
  const monitorContainerRef = useRef<HTMLDivElement>(null);

  const currentRhythm = RHYTHMS_CATALOG.find((r: CardiacRhythm) => r.id === selectedRhythmId) || RHYTHMS_CATALOG[0];

  useEffect(() => {
    const handleResize = () => {
      if (monitorContainerRef.current) {
        setMonitorWidth(monitorContainerRef.current.clientWidth - 24);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load static strip when needed or rhythm changes
  useEffect(() => {
    let isMounted = true;
    apiService.simulateECG(selectedRhythmId, 6.0).then(data => {
      if (isMounted) setStripData(data);
    });
    return () => { isMounted = false; };
  }, [selectedRhythmId]);

  // Update selection if prop changes
  useEffect(() => {
    if (initialRhythmId) setSelectedRhythmId(initialRhythmId);
  }, [initialRhythmId]);

  const handlePulse = useCallback(() => {
    setIsPulsing(true);
    setTimeout(() => setIsPulsing(false), 120);
  }, []);

  const filteredRhythms = RHYTHMS_CATALOG.filter((r: CardiacRhythm) => {
    const matchesCategory = selectedCategory === 'all' || r.category === selectedCategory;
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.category_es.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner & Module Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-clinical-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-sky-100 text-sky-800">
              <BookOpen className="w-4 h-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Ventana 1: Atlas Electrofisiológico Interactivo (LEARNING)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Simulación sintética Lead II de los 27 ritmos cardíacos principales de la literatura clínica y SkillStat.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="blue" size="md">
            Catálogo: 27 Ritmos Lead II
          </Badge>
          <Badge variant="emerald" size="md">
            Guías AHA / ERC 2025
          </Badge>
        </div>
      </div>

      {/* Main Grid: Left Rhythm Navigator (1 col) + Right ECG Viewer & Details (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Rhythm Library Selector (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-clinical-200 shadow-sm p-4 flex flex-col h-[740px]">
          {/* Search Bar */}
          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar arritmia, bloqueo, extrasístole..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white"
            />
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap gap-1 mb-3 pb-2 border-b border-slate-100">
            {RHYTHM_CATEGORIES.map((cat: { id: string; name: string; name_en: string }) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Rhythms List */}
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {filteredRhythms.map((rhythm: CardiacRhythm) => {
              const isSelected = rhythm.id === selectedRhythmId;
              return (
                <button
                  key={rhythm.id}
                  onClick={() => setSelectedRhythmId(rhythm.id)}
                  className={`w-full text-left p-2.5 rounded-lg text-xs transition-all flex items-center justify-between border ${
                    isSelected
                      ? 'bg-sky-50/80 border-sky-300 text-sky-950 font-semibold shadow-xs'
                      : 'border-transparent hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="truncate pr-2">
                    <div className="truncate font-medium">{rhythm.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">{rhythm.name_en}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {rhythm.heart_rate_bpm > 0 ? `${rhythm.heart_rate_bpm} lpm` : '0 lpm'}
                    </span>
                    <ChevronRight className={`w-3.5 h-3.5 ${isSelected ? 'text-sky-600' : 'text-slate-300'}`} />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-400 text-center font-mono">
            {filteredRhythms.length} ritmos disponibles en vista
          </div>
        </div>

        {/* Right Column: Telemetry, Monitor & Clinical Profile (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Telemetry Display Box */}
          <div className="bg-white rounded-xl border border-clinical-200 shadow-sm overflow-hidden">
            <TelemetryBar
              heartRate={currentRhythm.heart_rate_bpm}
              rhythmName={currentRhythm.name}
              displayMode={displayMode}
              onToggleDisplayMode={setDisplayMode}
              gridMode={gridMode}
              onToggleGridMode={setGridMode}
              caliperActive={caliperActive}
              onToggleCaliper={() => setCaliperActive(!caliperActive)}
              isPulsing={isPulsing}
            />

            {/* Canvas Monitor with Caliper Overlay */}
            <div ref={monitorContainerRef} className="relative p-3 bg-slate-50">
              {displayMode === 'dynamic' ? (
                <DynamicECGCanvas
                  rhythmId={currentRhythm.id}
                  gridMode={gridMode}
                  onBeatPulse={handlePulse}
                  height={280}
                />
              ) : (
                stripData ? (
                  <StaticECGCanvas
                    stripData={stripData}
                    gridMode={gridMode}
                    height={280}
                  />
                ) : (
                  <div className="w-full h-[280px] flex items-center justify-center text-xs text-slate-400 font-mono">
                    Cargando tira diagnóstica de 6 segundos...
                  </div>
                )
              )}

              {/* Electronic Caliper Overlay */}
              <CaliperTool
                active={caliperActive}
                width={monitorWidth || 760}
                height={280}
                timeSpanSeconds={6.0}
              />
            </div>
          </div>

          {/* Clinical Profile & Electrophysiological Tabs */}
          <div className="bg-white rounded-xl border border-clinical-200 shadow-sm p-5 space-y-4">
            {/* Tabs Header */}
            <div className="flex items-center justify-between border-b border-clinical-200 pb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('params')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'params'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>1. Desglose de Ondas & Parámetros</span>
                </button>

                <button
                  onClick={() => setActiveTab('physio')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'physio'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>2. Fisiopatología & Diagnóstico</span>
                </button>

                <button
                  onClick={() => setActiveTab('treatment')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'treatment'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Pill className="w-3.5 h-3.5" />
                  <span>3. Tratamiento Guías AHA/ERC</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                Cat: <span className="font-semibold text-slate-800">{currentRhythm.category_es}</span>
              </span>
            </div>

            {/* Tab 1: Parameters Breakdown */}
            {activeTab === 'params' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Frecuencia Cardíaca</div>
                    <div className="text-base font-bold text-slate-900 font-mono mt-0.5">{currentRhythm.heart_rate_bpm} lpm</div>
                    <div className="text-[10px] text-slate-500 font-mono">{currentRhythm.hr_range}</div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Intervalo PR</div>
                    <div className="text-base font-bold text-slate-900 font-mono mt-0.5">{currentRhythm.pr_interval_ms > 0 ? `${currentRhythm.pr_interval_ms} ms` : 'N/A'}</div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">{currentRhythm.pr_interval_range}</div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Duración Complejo QRS</div>
                    <div className="text-base font-bold text-slate-900 font-mono mt-0.5">{currentRhythm.qrs_duration_ms > 0 ? `${currentRhythm.qrs_duration_ms} ms` : 'N/A'}</div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">{currentRhythm.qrs_duration_range}</div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Intervalo QT / QTc</div>
                    <div className="text-base font-bold text-slate-900 font-mono mt-0.5">{currentRhythm.qt_qtc_ms}</div>
                    <div className="text-[10px] text-slate-500 font-mono">Bazzet correction</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-clinical-50 rounded-lg border border-clinical-200">
                    <span className="font-semibold text-slate-900 block mb-1">Morfología Onda P:</span>
                    <p className="text-slate-600 leading-relaxed">{currentRhythm.p_wave}</p>
                  </div>
                  <div className="p-3 bg-clinical-50 rounded-lg border border-clinical-200">
                    <span className="font-semibold text-slate-900 block mb-1">Regularidad del Ritmo:</span>
                    <p className="text-slate-600 leading-relaxed">{currentRhythm.regularity}</p>
                  </div>
                  <div className="p-3 bg-clinical-50 rounded-lg border border-clinical-200">
                    <span className="font-semibold text-slate-900 block mb-1">Segmento ST:</span>
                    <p className="text-slate-600 leading-relaxed">{currentRhythm.st_segment}</p>
                  </div>
                  <div className="p-3 bg-clinical-50 rounded-lg border border-clinical-200">
                    <span className="font-semibold text-slate-900 block mb-1">Onda T:</span>
                    <p className="text-slate-600 leading-relaxed">{currentRhythm.t_wave}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Pathophysiology & Differential */}
            {activeTab === 'physio' && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-clinical-50 rounded-lg border border-clinical-200">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 mb-1">
                    <HeartPulse className="w-4 h-4 text-sky-600" />
                    <span>Mecanismo Electrofisiológico y Conducción Bioeléctrica:</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed pl-5.5">{currentRhythm.electrophysiology}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="font-semibold text-slate-900 block mb-1">Etiología y Factores Desencadenantes:</span>
                    <p className="text-slate-600 leading-relaxed">{currentRhythm.etiology}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="font-semibold text-slate-900 block mb-1">Presentación Clínica & Signos:</span>
                    <p className="text-slate-600 leading-relaxed">{currentRhythm.clinical_presentation}</p>
                  </div>
                </div>

                <div className="p-3 bg-amber-50/60 rounded-lg border border-amber-200/80">
                  <span className="font-semibold text-amber-900 block mb-1">Diagnóstico Diferencial Clave:</span>
                  <p className="text-amber-800 leading-relaxed">{currentRhythm.differential_diagnosis}</p>
                </div>
              </div>
            )}

            {/* Tab 3: Treatment */}
            {activeTab === 'treatment' && (
              <div className="space-y-3 text-xs">
                <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2 font-semibold text-emerald-950 mb-2 text-sm">
                    <Pill className="w-4 h-4 text-emerald-600" />
                    <span>Protocolo Terapéutico y Conducta Médica (AHA ACLS / ESC 2025):</span>
                  </div>
                  <p className="text-emerald-900 leading-relaxed pl-6">{currentRhythm.treatment}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-600 flex items-start gap-2">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <strong>Criterio de Seguridad Hospitalaria:</strong> En pacientes inestables (hipotensión, dolor torácico isquémico, alteración del estado mental o shock), la intervención eléctrica sincronizada o marcapasos inmediato precede al manejo farmacológico según algoritmos ACLS.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
