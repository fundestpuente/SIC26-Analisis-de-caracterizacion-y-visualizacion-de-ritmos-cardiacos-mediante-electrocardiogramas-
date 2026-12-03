import React, { useState } from 'react';
import { Volume2, VolumeX, Heart, Grid, SlidersHorizontal, Activity } from 'lucide-react';
import { DisplayMode, GridMode } from '../../types/ecg';
import { soundService } from '../../services/soundService';

interface TelemetryBarProps {
  heartRate: number;
  rhythmName: string;
  displayMode: DisplayMode;
  onToggleDisplayMode: (mode: DisplayMode) => void;
  gridMode: GridMode;
  onToggleGridMode: (mode: GridMode) => void;
  caliperActive: boolean;
  onToggleCaliper: () => void;
  isPulsing?: boolean;
}

export const TelemetryBar: React.FC<TelemetryBarProps> = ({
  heartRate,
  rhythmName,
  displayMode,
  onToggleDisplayMode,
  gridMode,
  onToggleGridMode,
  caliperActive,
  onToggleCaliper,
  isPulsing = false,
}) => {
  const [isMuted, setIsMuted] = useState(soundService.getIsMuted());
  const [volume, setVolume] = useState(soundService.getVolume());

  const handleMuteToggle = () => {
    const muted = soundService.toggleMute();
    setIsMuted(muted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    soundService.setVolume(val);
    if (isMuted && val > 0) {
      setIsMuted(false);
      soundService.toggleMute();
    }
  };

  return (
    <div className="bg-white border-b border-clinical-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
      {/* Rhythm Name & Heart Rate telemetry */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 border border-rose-100 text-rose-600">
            <Heart className={`w-4 h-4 transition-transform duration-100 ${isPulsing ? 'scale-125 text-rose-700' : 'scale-100'}`} />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-slate-900 leading-none">
                {heartRate > 0 ? heartRate : '--'}
              </span>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider font-semibold">
                LPM / BPM
              </span>
            </div>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>

        <div className="hidden sm:block">
          <span className="text-xs font-semibold text-slate-800 tracking-tight block">
            {rhythmName}
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            Derivación II Bipolar Estándar · 1 mV = 10 mm
          </span>
        </div>
      </div>

      {/* Controls: Sound, Mode, Paper, Caliper */}
      <div className="flex items-center gap-3">
        {/* Sound Volume & Mute */}
        <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
          <button
            onClick={handleMuteToggle}
            title={isMuted ? 'Activar sonido QRS' : 'Silenciar'}
            className="text-slate-600 hover:text-slate-900 focus:outline-none"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-sky-600" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-16 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
            title="Volumen QRS Beep"
          />
        </div>

        {/* Dynamic Sweep vs Static Strip switch */}
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
          <button
            onClick={() => onToggleDisplayMode('dynamic')}
            className={`px-2.5 py-1 rounded-md transition-all ${
              displayMode === 'dynamic'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Barrido Dinámico
          </button>
          <button
            onClick={() => onToggleDisplayMode('static')}
            className={`px-2.5 py-1 rounded-md transition-all ${
              displayMode === 'static'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tira 6 Segundos
          </button>
        </div>

        {/* Paper Grid Switch */}
        <button
          onClick={() => onToggleGridMode(gridMode === 'paper' ? 'digital' : 'paper')}
          title="Alternar entre Papel Milimetrado Médico y Telemetría Digital"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all ${
            gridMode === 'paper'
              ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{gridMode === 'paper' ? 'Papel Médico' : 'Telemetría Digital'}</span>
        </button>

        {/* Caliper Tool Toggle */}
        <button
          onClick={onToggleCaliper}
          title="Herramienta Caliper: medir intervalos en ms y amplitud en mV"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all ${
            caliperActive
              ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Caliper (ms/mV)</span>
        </button>
      </div>
    </div>
  );
};
