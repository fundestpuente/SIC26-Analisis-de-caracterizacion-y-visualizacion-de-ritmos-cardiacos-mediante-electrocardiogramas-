import React, { useState } from 'react';
import { ActiveModule } from './types/ecg';
import { Header } from './components/layout/Header';
import { LearningView } from './views/LearningView';
import { PredictionView } from './views/PredictionView';
import { GameView } from './views/GameView';

export function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('learning');
  const [prepRhythmId, setPrepRhythmId] = useState<string>('nsr');

  const handleGoToPrep = (rhythmId: string) => {
    setPrepRhythmId(rhythmId);
    setActiveModule('learning');
  };

  return (
    <div className="min-h-screen flex flex-col bg-clinical-50 text-clinical-900 font-sans">
      {/* Navigation Header */}
      <Header activeModule={activeModule} onSelectModule={setActiveModule} />

      {/* Main Module View */}
      <main className="flex-1">
        {activeModule === 'learning' && (
          <LearningView initialRhythmId={prepRhythmId} />
        )}
        {activeModule === 'prediction' && (
          <PredictionView />
        )}
        {activeModule === 'game' && (
          <GameView onGoToPrep={handleGoToPrep} />
        )}
      </main>

      {/* Corporate Medical Footer */}
      <footer className="bg-white border-t border-clinical-200 mt-12 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">CardioSim B2B · Simulador educativo de ECG</span>
            <span>·</span>
            <span>Electrofisiología & Bioingeniería</span>
            <span>·</span>
            <span className="font-semibold text-slate-700">Samsung Innovation Campus · Ecuador 2026</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
            <span>AHA / ERC ACLS Protocol Standards</span>
            <span>·</span>
            <span>Lead II 25mm/s 10mm/mV</span>
            <span>·</span>
            <span>FastAPI + React 18</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
