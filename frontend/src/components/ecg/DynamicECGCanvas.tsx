import React, { useRef, useEffect, useState } from 'react';
import { GridMode } from '../../types/ecg';
import { soundService } from '../../services/soundService';

interface DynamicCanvasProps {
  rhythmId: string;
  gridMode: GridMode;
  onBeatPulse?: () => void;
  height?: number;
}

export const DynamicECGCanvas: React.FC<DynamicCanvasProps> = ({
  rhythmId,
  gridMode,
  onBeatPulse,
  height = 280,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBeatPulseRef = useRef(onBeatPulse);

  useEffect(() => {
    onBeatPulseRef.current = onBeatPulse;
  }, [onBeatPulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let sweepX = 0;
    let prevY = height / 2;
    let lastTime = performance.now();
    let simTime = 0;

    const container = containerRef.current;
    let canvasW = container?.clientWidth || 800;
    if (canvasW < 200) canvasW = 800;
    canvas.width = canvasW;
    canvas.height = height;

    const handleResize = () => {
      if (container) {
        const newW = container.clientWidth;
        if (newW > 100 && Math.abs(newW - canvasW) > 10) {
          canvasW = newW;
          canvas.width = newW;
          drawGrid(ctx, 0, newW);
          sweepX = 0;
        }
      }
    };
    window.addEventListener('resize', handleResize);

    // Medical scale calibration:
    // 25 mm/s standard speed. On desktop, ~1 mm is ~3.78 px.
    // 6.0 seconds spans the entire width.
    const pixelsPerMv = (height * 0.40) / 1.5; // ~1.5 mV fits in 40% height

    // Gaussian helper
    const g = (time: number, center: number, w: number, amp: number) => {
      if (w <= 0) return 0;
      return amp * Math.exp(-Math.pow(time - center, 2) / (2 * Math.pow(w, 2)));
    };

    // Calculate voltage and R-peak for any of the 27 rhythms
    const getVoltageAtTime = (t: number, rId: string): { voltage: number; isR: boolean } => {
      if (rId === 'asystole') {
        const v = 0.02 * Math.sin(t * 1.5) + (Math.random() - 0.5) * 0.015;
        return { voltage: v, isR: false };
      }

      if (rId === 'ventricular_fibrillation') {
        const f1 = 4.2 + 0.8 * Math.sin(t * 1.5);
        const f2 = 6.8 + 1.2 * Math.cos(t * 2.1);
        const f3 = 9.5 + 1.5 * Math.sin(t * 3.7);
        const amp = 0.45 + 0.25 * Math.sin(t * 0.9);
        const v = amp * (0.55 * Math.sin(2 * Math.PI * f1 * t) + 0.35 * Math.sin(2 * Math.PI * f2 * t) + 0.20 * Math.sin(2 * Math.PI * f3 * t)) + (Math.random() - 0.5) * 0.04;
        return { voltage: v, isR: false };
      }

      // 1. Third Degree AV Block: Complete AV Dissociation
      if (rId === 'third_degree_avb') {
        let v = 0;
        const pCycle = t % 0.80; // independent P at ~75 bpm
        v += g(pCycle, 0.12, 0.045, 0.16);
        const vCycle = t % 1.85; // independent wide escape at ~32 bpm
        const rTime = 0.40;
        const rVal = g(vCycle, rTime, 0.055, 1.15);
        v += -0.15 * g(vCycle, rTime - 0.03, 0.02, 1);
        v += rVal;
        v += g(vCycle, rTime + 0.055, 0.065, -0.65);
        v += g(vCycle, rTime + 0.32, 0.090, -0.42);
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR: rVal > 0.80 };
      }

      // 2. Mobitz I (Wenckebach): PR prolongs then drops QRS
      if (rId === 'second_degree_avb_type1') {
        const cycleT = t % 3.20;
        const beatIdx = Math.floor(cycleT / 0.80);
        const beatT = cycleT % 0.80;
        let v = 0;
        let isR = false;
        if (beatIdx < 3) {
          const prs = [0.16, 0.24, 0.32];
          const pr = prs[beatIdx];
          const rTime = 0.20 + pr;
          v += g(beatT, rTime - pr, 0.045, 0.16);
          v += -0.15 * g(beatT, rTime - 0.025, 0.015, 1);
          const rVal = g(beatT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(beatT, rTime + 0.030, 0.020, -0.32);
          v += g(beatT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else {
          v += g(beatT, 0.20, 0.045, 0.16); // Dropped QRS
        }
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 3. Mobitz II: Fixed PR, wide QRS, sudden dropped beat
      if (rId === 'second_degree_avb_type2') {
        const cycleT = t % 2.55;
        const beatIdx = Math.floor(cycleT / 0.85);
        const beatT = cycleT % 0.85;
        let v = 0;
        let isR = false;
        if (beatIdx < 2) {
          const pr = 0.18;
          const rTime = 0.38;
          v += g(beatT, rTime - pr, 0.045, 0.16);
          v += -0.15 * g(beatT, rTime - 0.03, 0.02, 1);
          const rVal = g(beatT, rTime, 0.055, 1.15);
          v += rVal;
          v += g(beatT, rTime + 0.055, 0.065, -0.65);
          v += g(beatT, rTime + 0.32, 0.090, -0.42);
          if (rVal > 0.85) isR = true;
        } else {
          v += g(beatT, 0.20, 0.045, 0.16);
        }
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 4. 2:1 AV Block: 2 P waves per 1 QRS
      if (rId === 'second_degree_avb_2to1') {
        const cycleT = t % 1.50;
        const p1Time = 0.15;
        const rTime = 0.33;
        const p2Time = 0.90;
        let v = 0;
        v += g(cycleT, p1Time, 0.045, 0.16);
        v += -0.15 * g(cycleT, rTime - 0.025, 0.015, 1);
        const rVal = g(cycleT, rTime, 0.024, 1.25);
        v += rVal;
        v += g(cycleT, rTime + 0.030, 0.020, -0.32);
        v += g(cycleT, rTime + 0.28, 0.075, 0.32);
        v += g(cycleT, p2Time, 0.045, 0.16);
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR: rVal > 0.85 };
      }

      // 5. Sinus Exit Block: dropped beat where pause is exact multiple of PP
      if (rId === 'sinus_exit_block') {
        const cycleT = t % 3.40;
        let v = 0;
        let isR = false;
        const beats = [0.0, 0.85, 2.55];
        beats.forEach(bOffset => {
          const bT = cycleT - bOffset;
          if (bT >= 0 && bT < 0.85) {
            const rTime = 0.36;
            v += g(bT, rTime - 0.16, 0.045, 0.16);
            v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
            const rVal = g(bT, rTime, 0.022, 1.25);
            v += rVal;
            v += g(bT, rTime + 0.030, 0.020, -0.32);
            v += g(bT, rTime + 0.28, 0.075, 0.32);
            if (rVal > 0.85) isR = true;
          }
        });
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 6. Sinus Arrest: prolonged pause > 2.0s
      if (rId === 'sinus_arrest') {
        const cycleT = t % 4.85;
        let v = 0;
        let isR = false;
        const beats = [0.0, 3.25, 4.05];
        beats.forEach(bOffset => {
          const bT = cycleT - bOffset;
          if (bT >= 0 && bT < 0.80) {
            const rTime = 0.36;
            v += g(bT, rTime - 0.16, 0.045, 0.16);
            v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
            const rVal = g(bT, rTime, 0.022, 1.25);
            v += rVal;
            v += g(bT, rTime + 0.030, 0.020, -0.32);
            v += g(bT, rTime + 0.28, 0.075, 0.32);
            if (rVal > 0.85) isR = true;
          }
        });
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 7. NSR with PAC: premature beat with abnormal P
      if (rId === 'nsr_with_pac') {
        const cycleT = t % 3.10;
        let v = 0;
        let isR = false;
        if (cycleT < 0.80) {
          const bT = cycleT;
          const rTime = 0.36;
          v += g(bT, rTime - 0.16, 0.045, 0.16);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else if (cycleT < 1.60) {
          const bT = cycleT - 0.80;
          const rTime = 0.36;
          v += g(bT, rTime - 0.16, 0.045, 0.16);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else if (cycleT < 2.12) {
          const bT = cycleT - 1.60;
          const rTime = 0.23;
          v += g(bT, rTime - 0.13, 0.035, 0.24);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        }
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 8. NSR with PJC: premature inverted P
      if (rId === 'nsr_with_pjc') {
        const cycleT = t % 3.20;
        let v = 0;
        let isR = false;
        if (cycleT < 0.80) {
          const bT = cycleT;
          const rTime = 0.36;
          v += g(bT, rTime - 0.16, 0.045, 0.16);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else if (cycleT < 1.60) {
          const bT = cycleT - 0.80;
          const rTime = 0.36;
          v += g(bT, rTime - 0.16, 0.045, 0.16);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else if (cycleT < 2.12) {
          const bT = cycleT - 1.60;
          const rTime = 0.19;
          v += g(bT, rTime - 0.09, 0.035, -0.18);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        }
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 9. NSR with PVC: premature wide bizarre QRS with full compensatory pause
      if (rId === 'nsr_with_pvc') {
        const cycleT = t % 3.20;
        let v = 0;
        let isR = false;
        if (cycleT < 0.80) {
          const bT = cycleT;
          const rTime = 0.36;
          v += g(bT, rTime - 0.16, 0.045, 0.16);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else if (cycleT < 1.60) {
          const bT = cycleT - 0.80;
          const rTime = 0.36;
          v += g(bT, rTime - 0.16, 0.045, 0.16);
          v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
          const rVal = g(bT, rTime, 0.022, 1.25);
          v += rVal;
          v += g(bT, rTime + 0.030, 0.020, -0.32);
          v += g(bT, rTime + 0.28, 0.075, 0.32);
          if (rVal > 0.85) isR = true;
        } else if (cycleT < 2.10) {
          const bT = cycleT - 1.60;
          const rTime = 0.20;
          const rVal = g(bT, rTime, 0.055, 1.30);
          v += rVal;
          v += g(bT, rTime + 0.055, 0.065, -0.75);
          v += g(bT, rTime + 0.30, 0.090, -0.50);
          if (rVal > 0.85) isR = true;
        }
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // 10. Wandering Pacemaker
      if (rId === 'wandering_pacemaker') {
        const cycleT = t % 3.50;
        const pConfigs = [
          { start: 0.0, dur: 0.85, pAmp: 0.18, pr: 0.16 },
          { start: 0.85, dur: 0.90, pAmp: 0.07, pr: 0.12 },
          { start: 1.75, dur: 0.85, pAmp: -0.14, pr: 0.10 },
          { start: 2.60, dur: 0.90, pAmp: 0.22, pr: 0.18 },
        ];
        let v = 0;
        let isR = false;
        pConfigs.forEach(cfg => {
          const bT = cycleT - cfg.start;
          if (bT >= 0 && bT < cfg.dur) {
            const rTime = 0.36;
            v += g(bT, rTime - cfg.pr, 0.045, cfg.pAmp);
            v += -0.15 * g(bT, rTime - 0.025, 0.015, 1);
            const rVal = g(bT, rTime, 0.022, 1.25);
            v += rVal;
            v += g(bT, rTime + 0.030, 0.020, -0.32);
            v += g(bT, rTime + 0.28, 0.075, 0.32);
            if (rVal > 0.85) isR = true;
          }
        });
        v += (Math.random() - 0.5) * 0.02;
        return { voltage: v, isR };
      }

      // Standard parametric rhythms:
      let bpm = 72;
      let hasP = true;
      let pInverted = false;
      let pSpike = false;
      let vSpike = false;
      let wideQrs = false;
      let prInterval = 0.16;

      if (rId === 'sinus_bradycardia') bpm = 48;
      else if (rId === 'sinus_tachycardia') { bpm = 128; prInterval = 0.13; }
      else if (rId === 'svt') { bpm = 185; hasP = false; }
      else if (rId === 'paced_atrial') { bpm = 70; pSpike = true; }
      else if (rId === 'first_degree_avb') { bpm = 68; prInterval = 0.26; }
      else if (rId === 'junctional_rhythm') { bpm = 46; pInverted = true; prInterval = 0.08; }
      else if (rId === 'accelerated_junctional') { bpm = 78; pInverted = true; prInterval = 0.08; }
      else if (rId === 'junctional_tachycardia') { bpm = 130; pInverted = true; prInterval = 0.07; }
      else if (rId === 'idioventricular') { bpm = 30; hasP = false; wideQrs = true; }
      else if (rId === 'accelerated_ivr') { bpm = 80; hasP = false; wideQrs = true; }
      else if (rId === 'ventricular_tachycardia') { bpm = 170; hasP = false; wideQrs = true; }
      else if (rId === 'paced_ventricular') { bpm = 70; hasP = false; vSpike = true; wideQrs = true; }

      let rr = 60.0 / bpm;
      if (rId === 'atrial_fibrillation') {
        rr = 0.52 + 0.15 * Math.sin(t * 0.8);
        hasP = false;
      } else if (rId === 'sinus_arrhythmia') {
        rr = 0.85 + 0.20 * Math.sin((2 * Math.PI * t) / 4.0);
      }

      const cycleTime = t % rr;
      const rTime = Math.max(0.20, prInterval + 0.06);
      const pTime = rTime - prInterval;
      const qTime = rTime - 0.025;
      const sTime = rTime + 0.030;
      const tTime = rTime + (wideQrs ? 0.35 : 0.28);

      let v = 0;
      if (pSpike && Math.abs(cycleTime - (pTime - 0.035)) < 0.015) v += 1.6;
      if (vSpike && Math.abs(cycleTime - (rTime - 0.025)) < 0.015) v += 1.8;

      if (hasP) {
        const pAmp = pInverted ? -0.16 : 0.16;
        v += g(cycleTime, pTime, 0.045, pAmp);
      }
      v += -0.15 * g(cycleTime, qTime, 0.015, 1);
      const rVal = (wideQrs ? 1.10 : 1.25) * g(cycleTime, rTime, wideQrs ? 0.055 : 0.022, 1);
      v += rVal;
      v += (wideQrs ? -0.65 : -0.32) * g(cycleTime, sTime, wideQrs ? 0.060 : 0.020, 1);
      v += (wideQrs ? -0.45 : 0.32) * g(cycleTime, tTime, wideQrs ? 0.090 : 0.075, 1);

      if (rId === 'atrial_flutter') {
        const fPhase = (t % 0.20) / 0.20;
        v += -0.22 * (2 * (fPhase - Math.floor(fPhase + 0.5)));
      } else if (rId === 'atrial_fibrillation') {
        v += 0.08 * Math.sin(2 * Math.PI * 6.5 * t) + 0.05 * Math.sin(2 * Math.PI * 8.2 * t);
      }

      v += (Math.random() - 0.5) * 0.02;
      return { voltage: v, isR: rVal > 0.85 };
    };

    // Draw initial static background grid
    const drawGrid = (context: CanvasRenderingContext2D, targetX: number, spanWidth: number) => {
      const isPaper = gridMode === 'paper';
      context.fillStyle = isPaper ? '#FFF5F5' : '#F8FAFC';
      context.fillRect(targetX, 0, spanWidth, height);

      // Minor grid: 1 mm (~7.5 px)
      const minorStep = 7.5;
      context.lineWidth = 0.5;
      context.strokeStyle = isPaper ? '#FECDD3' : '#E2E8F0';

      context.beginPath();
      const startCol = Math.floor(targetX / minorStep) * minorStep;
      for (let x = startCol; x <= targetX + spanWidth; x += minorStep) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += minorStep) {
        context.moveTo(targetX, y);
        context.lineTo(targetX + spanWidth, y);
      }
      context.stroke();

      // Major grid: 5 mm (5 minor steps = 37.5 px)
      const majorStep = minorStep * 5;
      context.lineWidth = 1.0;
      context.strokeStyle = isPaper ? '#FDA4AF' : '#CBD5E1';

      context.beginPath();
      const startMajorCol = Math.floor(targetX / majorStep) * majorStep;
      for (let x = startMajorCol; x <= targetX + spanWidth; x += majorStep) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += majorStep) {
        context.moveTo(targetX, y);
        context.lineTo(targetX + spanWidth, y);
      }
      context.stroke();
    };

    // Fill entire canvas initially
    drawGrid(ctx, 0, canvas.width);

    let lastRPeakTrigger = 0;

    const render = (now: number) => {
      const currentW = canvas.width;
      const dt = Math.min((now - lastTime) / 1000, 0.05); // cap at 50ms
      lastTime = now;
      simTime += dt;

      const sweepSpeedPxPerSec = currentW / 6.0;
      const dx = sweepSpeedPxPerSec * dt;
      const nextX = sweepX + dx;

      // Erase ahead (phosphor sweep bar)
      const eraseWidth = Math.max(25, dx * 4);
      const eraseX = sweepX;
      if (eraseX + eraseWidth > currentW) {
        drawGrid(ctx, eraseX, currentW - eraseX);
        drawGrid(ctx, 0, (eraseX + eraseWidth) - currentW);
      } else {
        drawGrid(ctx, eraseX, eraseWidth);
      }

      // Compute voltage for current simulation time
      const { voltage, isR } = getVoltageAtTime(simTime, rhythmId);
      const isRPeak = isR && (now - lastRPeakTrigger > 250);
      if (isRPeak) {
        lastRPeakTrigger = now;
      }

      // Convert voltage to Y coordinate (inverted canvas Y axis)
      const centerY = height / 2;
      const currentY = centerY - (voltage * pixelsPerMv);

      // Trigger audio beep and visual pulse
      if (isRPeak) {
        soundService.playRPeakBeep();
        if (onBeatPulseRef.current) {
          onBeatPulseRef.current();
        }
      }

      // Draw trace segment
      ctx.beginPath();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = gridMode === 'paper' ? '#0F172A' : '#0284C7';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (nextX >= currentW) {
        // Wrap around edge
        ctx.moveTo(sweepX, prevY);
        ctx.lineTo(currentW, currentY);
        ctx.stroke();

        sweepX = 0;
        prevY = currentY;
      } else {
        ctx.moveTo(sweepX, prevY);
        ctx.lineTo(nextX, currentY);
        ctx.stroke();

        sweepX = nextX;
        prevY = currentY;
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [rhythmId, gridMode, height]);

  return (
    <div ref={containerRef} className="relative w-full rounded-xl overflow-hidden ecg-paper-shadow border border-slate-200">
      <canvas
        ref={canvasRef}
        height={height}
        className="block w-full h-[280px]"
      />
    </div>
  );
};
