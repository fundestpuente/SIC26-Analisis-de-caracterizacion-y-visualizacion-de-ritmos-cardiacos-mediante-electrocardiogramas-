import React from 'react';
import { ActiveModule } from '../../types/ecg';
import { Activity, BookOpen, BrainCircuit, Gamepad2, HeartPulse } from 'lucide-react';

interface HeaderProps {
  activeModule: ActiveModule;
  onSelectModule: (module: ActiveModule) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeModule, onSelectModule }) => {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-clinical-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Clinical Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center text-white shadow-sm ring-1 ring-slate-800">
              <Activity className="w-5 h-5 text-sky-400 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">CardioSim B2B</span>
                <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200 rounded">
                  Clinical 1.0
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium hidden sm:block">
                Electrofisiología y simulación bioeléctrica · <span className="font-semibold text-slate-600">Samsung Innovation Campus</span>
              </p>
            </div>
          </div>

          {/* Module Navigation Tabs */}
          <nav className="flex items-center p-1 bg-clinical-100 rounded-xl border border-clinical-200">
            <button
              onClick={() => onSelectModule('learning')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeModule === 'learning'
                  ? 'bg-white text-slate-900 shadow-sm border border-clinical-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <BookOpen className={`w-4 h-4 ${activeModule === 'learning' ? 'text-sky-600' : 'text-slate-400'}`} />
              <span>1. Learning</span>
            </button>

            <button
              onClick={() => onSelectModule('prediction')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeModule === 'prediction'
                  ? 'bg-white text-slate-900 shadow-sm border border-clinical-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <BrainCircuit className={`w-4 h-4 ${activeModule === 'prediction' ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>2. Predicción ML</span>
            </button>

            <button
              onClick={() => onSelectModule('game')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeModule === 'game'
                  ? 'bg-white text-slate-900 shadow-sm border border-clinical-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Gamepad2 className={`w-4 h-4 ${activeModule === 'game' ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>3. SkillStat Game</span>
            </button>
          </nav>

          {/* System Status / Derivation Info */}
          <div className="hidden lg:flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-slate-600 font-medium">Lead II Standard</span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-700 font-semibold">25 mm/s · 10 mm/mV</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
