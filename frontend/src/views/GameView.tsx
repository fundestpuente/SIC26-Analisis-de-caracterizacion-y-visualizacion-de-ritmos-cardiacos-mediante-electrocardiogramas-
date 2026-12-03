import React, { useState, useEffect, useRef } from 'react';
import { GameChallenge, GameVerification, GridMode, DisplayMode, CardiacRhythm } from '../types/ecg';
import { RHYTHMS_CATALOG } from '../data/rhythmsData';
import { apiService } from '../services/api';
import { DynamicECGCanvas } from '../components/ecg/DynamicECGCanvas';
import { StaticECGCanvas } from '../components/ecg/StaticECGCanvas';
import { TelemetryBar } from '../components/layout/TelemetryBar';
import { Badge } from '../components/common/Badge';
import {
  Gamepad2,
  Play,
  RotateCcw,
  BookOpen,
  Award,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  HelpCircle,
  Sparkles
} from 'lucide-react';

interface GameViewProps {
  onGoToPrep: (rhythmId: string) => void;
}

export const GameView: React.FC<GameViewProps> = ({ onGoToPrep }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentChallenge, setCurrentChallenge] = useState<GameChallenge | null>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('dynamic');
  const [gridMode, setGridMode] = useState<GridMode>('paper');
  const [verification, setVerification] = useState<GameVerification | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Scoring Metrics
  const [attempts, setAttempts] = useState<number>(0);
  const [correct, setCorrect] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [timerSeconds, setTimerSeconds] = useState<number>(60);
  const [showIntroModal, setShowIntroModal] = useState<boolean>(false);
  const [showTimeUpModal, setShowTimeUpModal] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load new challenge
  const loadNewChallenge = async () => {
    setSelectedId(null);
    setVerification(null);
    const challenge = await apiService.getGameChallenge();
    setCurrentChallenge(challenge);
  };

  // Start Game
  const handlePlay = () => {
    setIsPlaying(true);
    setAttempts(0);
    setCorrect(0);
    setStreak(0);
    setTimerSeconds(60);
    setShowTimeUpModal(false);
    loadNewChallenge();
  };

  // Reset Game
  const handleReset = () => {
    setIsPlaying(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setAttempts(0);
    setCorrect(0);
    setStreak(0);
    setTimerSeconds(60);
    setVerification(null);
    setSelectedId(null);
    setCurrentChallenge(null);
    setShowTimeUpModal(false);
  };

  // Timer tick
  useEffect(() => {
    if (isPlaying && !verification && timerSeconds > 0) {
      timerRef.current = setInterval(() => {
        setTimerSeconds(prev => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setShowTimeUpModal(true);
            setIsPlaying(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, verification]);

  // Answer selection
  const handleSelectAnswer = async (rhythmId: string) => {
    if (!isPlaying || verification || !currentChallenge || timerSeconds <= 0) return;

    setSelectedId(rhythmId);
    if (timerRef.current) clearInterval(timerRef.current);

    const result = await apiService.verifyGameAnswer(currentChallenge.challenge_id, rhythmId);
    setVerification(result);
    setAttempts(prev => prev + 1);

    if (result.is_correct) {
      setCorrect(prev => prev + 1);
      setStreak(prev => {
        const next = prev + 1;
        if (next > bestStreak) setBestStreak(next);
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  // 5 Columns of SkillStat (Lead II 27 rhythms)
  const colSinus = RHYTHMS_CATALOG.filter((r: CardiacRhythm) => r.category === 'Sinus Rhythms');
  const colAtrial = RHYTHMS_CATALOG.filter((r: CardiacRhythm) => r.category === 'Atrial Rhythms');
  const colAV = RHYTHMS_CATALOG.filter((r: CardiacRhythm) => r.category === 'AV Blocks');
  const colJunctional = RHYTHMS_CATALOG.filter((r: CardiacRhythm) => r.category === 'Junctional Rhythms');
  const colVentricular = RHYTHMS_CATALOG.filter((r: CardiacRhythm) => r.category === 'Ventricular Rhythms');

  const accuracyPct = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-clinical-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-emerald-100 text-emerald-800">
              <Gamepad2 className="w-4 h-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Ventana 3: SkillStat 6-Second ECG Challenge (GAME)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Identifica el ritmo mostrado en pantalla bajo presión de tiempo con retroalimentación pedagógica instantánea.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowIntroModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-all"
            title="Ver reglas e instrucciones oficiales de SkillStat Six Second ECG"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
            <span>Instrucciones</span>
          </button>
          {!isPlaying ? (
            <button
              onClick={handlePlay}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Iniciar Juego / Play</span>
            </button>
          ) : (
            <>
              {verification && (
                <button
                  onClick={loadNewChallenge}
                  className="flex items-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
                >
                  <span>Siguiente Ritmo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Real-Time Clinical Scoreboard (SkillStat style) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-white p-3 rounded-xl border border-clinical-200 shadow-sm font-mono text-center">
        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
          <div className="text-[10px] text-slate-400 uppercase"># Intentos</div>
          <div className="text-xl font-bold text-slate-900 mt-0.5">{attempts}</div>
        </div>

        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
          <div className="text-[10px] text-slate-400 uppercase"># Aciertos</div>
          <div className="text-xl font-bold text-emerald-600 mt-0.5">{correct}</div>
        </div>

        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
          <div className="text-[10px] text-slate-400 uppercase">% Precisión</div>
          <div className="text-xl font-bold text-sky-600 mt-0.5">{accuracyPct}%</div>
        </div>

        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
          <div className="text-[10px] text-slate-400 uppercase">Racha / Máx</div>
          <div className="text-xl font-bold text-amber-600 mt-0.5">{streak} / {bestStreak}</div>
        </div>

        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100 col-span-2 sm:col-span-1">
          <div className="text-[10px] text-slate-400 uppercase">Tiempo Restante</div>
          <div className={`text-xl font-bold mt-0.5 ${timerSeconds <= 10 ? 'text-rose-600 animate-pulse' : 'text-slate-900'}`}>
            00:{timerSeconds.toString().padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Screen Monitor for Challenge */}
      <div className="bg-white rounded-xl border border-clinical-200 shadow-sm overflow-hidden">
        <TelemetryBar
          heartRate={currentChallenge ? currentChallenge.heart_rate_bpm : 0}
          rhythmName={isPlaying ? (verification ? verification.correct_name : '¿Cuál es este ritmo? (Identifícalo abajo)') : 'Presiona "Play" para comenzar el desafío'}
          displayMode={displayMode}
          onToggleDisplayMode={setDisplayMode}
          gridMode={gridMode}
          onToggleGridMode={setGridMode}
          caliperActive={false}
          onToggleCaliper={() => {}}
        />

        <div className="relative p-3 bg-slate-50">
          {isPlaying && currentChallenge ? (
            displayMode === 'dynamic' ? (
              <DynamicECGCanvas
                rhythmId={currentChallenge.challenge_id}
                gridMode={gridMode}
                height={260}
              />
            ) : (
              <StaticECGCanvas
                stripData={currentChallenge}
                gridMode={gridMode}
                height={260}
              />
            )
          ) : (
            <div className="w-full h-[260px] rounded-xl border border-dashed border-slate-300 bg-slate-100 flex flex-col items-center justify-center p-6 text-center">
              <Gamepad2 className="w-10 h-10 text-slate-400 mb-2" />
              <h3 className="text-sm font-bold text-slate-800">Simulador Clínico 6-Second Challenge Listo</h3>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Haz clic en <strong>"Iniciar Juego / Play"</strong>. Aparecerá un trazado anónimo de los 27 ritmos y deberás seleccionarlo en el panel inferior antes de que termine el tiempo.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Immediate Pedagogical Feedback Banner */}
      {verification && (
        <div
          className={`p-4 rounded-xl border shadow-sm transition-all ${
            verification.is_correct
              ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
              : 'bg-rose-50/90 border-rose-300 text-rose-950'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-black/10">
            <div className="flex items-center gap-2">
              {verification.is_correct ? (
                <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
              )}
              <div>
                <h4 className="text-sm font-bold">{verification.feedback}</h4>
                <span className="text-xs opacity-80">Categoría: {verification.category}</span>
              </div>
            </div>

            {/* Prep Mode Button */}
            <button
              onClick={() => onGoToPrep(verification.prep_rhythm_id)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 shadow-xs hover:bg-slate-50 transition-all shrink-0"
              title="Ir a la Ventana 1 de Aprendizaje para estudiar a fondo este ritmo"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-600" />
              <span>Modo Prep / Estudiar este Ritmo</span>
            </button>
          </div>

          {/* Key Electrophysiological Criteria */}
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 bg-white/70 rounded-lg border border-black/5">
              <span className="font-semibold block text-[11px] opacity-75">Frecuencia & Regularidad:</span>
              <p className="mt-0.5">{verification.key_criteria.heart_rate}</p>
              <p>{verification.key_criteria.regularity}</p>
            </div>

            <div className="p-2.5 bg-white/70 rounded-lg border border-black/5">
              <span className="font-semibold block text-[11px] opacity-75">Onda P & Complejo QRS:</span>
              <p className="mt-0.5">{verification.key_criteria.p_wave}</p>
              <p>{verification.key_criteria.qrs_duration}</p>
            </div>

            <div className="p-2.5 bg-white/70 rounded-lg border border-black/5">
              <span className="font-semibold block text-[11px] opacity-75">Conducta Médica / Tratamiento:</span>
              <p className="mt-0.5 truncate">{verification.key_criteria.treatment}</p>
            </div>
          </div>
        </div>
      )}

      {/* 5-Column SkillStat Interactive Selection Grid */}
      <div className="bg-white rounded-xl border border-clinical-200 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Diagnóstico Diferencial: Selecciona el ritmo correspondiente
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            {isPlaying ? 'Haz clic en el diagnóstico correcto' : 'Activa el juego para interactuar'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Col 1: Sinus Rhythms */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
              Sinusales (6)
            </div>
            {colSinus.map((r: CardiacRhythm) => (
              <button
                key={r.id}
                disabled={!isPlaying || !!verification}
                onClick={() => handleSelectAnswer(r.id)}
                className={`w-full text-left p-2 rounded-lg text-[11px] font-medium transition-all border ${
                  verification && verification.correct_id === r.id
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                    : selectedId === r.id && verification && !verification.is_correct
                    ? 'bg-rose-100 border-rose-400 text-rose-950'
                    : isPlaying
                    ? 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {r.name_en}
              </button>
            ))}
          </div>

          {/* Col 2: Atrial Rhythms */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
              Auriculares (5)
            </div>
            {colAtrial.map((r: CardiacRhythm) => (
              <button
                key={r.id}
                disabled={!isPlaying || !!verification}
                onClick={() => handleSelectAnswer(r.id)}
                className={`w-full text-left p-2 rounded-lg text-[11px] font-medium transition-all border ${
                  verification && verification.correct_id === r.id
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                    : selectedId === r.id && verification && !verification.is_correct
                    ? 'bg-rose-100 border-rose-400 text-rose-950'
                    : isPlaying
                    ? 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {r.name_en}
              </button>
            ))}
          </div>

          {/* Col 3: AV Blocks */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
              Bloqueos AV (5)
            </div>
            {colAV.map((r: CardiacRhythm) => (
              <button
                key={r.id}
                disabled={!isPlaying || !!verification}
                onClick={() => handleSelectAnswer(r.id)}
                className={`w-full text-left p-2 rounded-lg text-[11px] font-medium transition-all border ${
                  verification && verification.correct_id === r.id
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                    : selectedId === r.id && verification && !verification.is_correct
                    ? 'bg-rose-100 border-rose-400 text-rose-950'
                    : isPlaying
                    ? 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {r.name_en}
              </button>
            ))}
          </div>

          {/* Col 4: Junctional Rhythms */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
              De la Unión (5)
            </div>
            {colJunctional.map((r: CardiacRhythm) => (
              <button
                key={r.id}
                disabled={!isPlaying || !!verification}
                onClick={() => handleSelectAnswer(r.id)}
                className={`w-full text-left p-2 rounded-lg text-[11px] font-medium transition-all border ${
                  verification && verification.correct_id === r.id
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                    : selectedId === r.id && verification && !verification.is_correct
                    ? 'bg-rose-100 border-rose-400 text-rose-950'
                    : isPlaying
                    ? 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {r.name_en}
              </button>
            ))}
          </div>

          {/* Col 5: Ventricular Rhythms */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
              Ventriculares (6)
            </div>
            {colVentricular.map((r: CardiacRhythm) => (
              <button
                key={r.id}
                disabled={!isPlaying || !!verification}
                onClick={() => handleSelectAnswer(r.id)}
                className={`w-full text-left p-2 rounded-lg text-[11px] font-medium transition-all border ${
                  verification && verification.correct_id === r.id
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                    : selectedId === r.id && verification && !verification.is_correct
                    ? 'bg-rose-100 border-rose-400 text-rose-950'
                    : isPlaying
                    ? 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {r.name_en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SkillStat Intro & Rules Modal */}
      {showIntroModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs">
                  6s
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">The 6 Second ECG</h3>
                  <p className="text-xs text-sky-600 font-semibold">Explore. Review. Play.</p>
                </div>
              </div>
              <button
                onClick={() => setShowIntroModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The Six Second ECG Simulator generates 27 of the most common cardiac rhythms (lead II) for you to explore and identify. Begin by selecting <strong>'Play'</strong>. Identify the rhythm displayed by selecting its name below. If correct, the timer will stop. Select <strong>'Next Rhythm'</strong> to randomly select another ECG rhythm and trigger the clock to continue. At any time, select <strong>'Reset'</strong> to end the game. Choosing <strong>'Prep'</strong> will close the game and open <strong>'Prep'</strong> mode. Good luck!
            </p>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => {
                  setShowIntroModal(false);
                  if (!isPlaying) handlePlay();
                }}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Time-Up Summary Modal */}
      {showTimeUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 max-w-md w-full space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">¡Tiempo Cumplido! (60s)</h3>
              <p className="text-xs text-slate-500 mt-1">Has finalizado tu ronda del SkillStat 6-Second Challenge.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono py-2">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase block">Aciertos / Intentos</span>
                <span className="text-lg font-bold text-slate-900">{correct} / {attempts}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase block">Precisión</span>
                <span className="text-lg font-bold text-sky-600">{accuracyPct}%</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 col-span-2">
                <span className="text-[10px] text-slate-400 uppercase block">Mejor Racha de Aciertos</span>
                <span className="text-lg font-bold text-amber-600">{bestStreak} consecutivas</span>
              </div>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={handlePlay}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Jugar Otra Ronda</span>
              </button>
              <button
                onClick={() => {
                  setShowTimeUpModal(false);
                  handleReset();
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-all"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
