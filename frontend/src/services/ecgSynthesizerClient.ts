/**
 * Client-Side ECG Synthesizer Engine
 * Generates continuous parametric signals at 60/250 FPS for smooth Canvas rendering.
 */

import { ECGStripResponse } from '../types/ecg';

export class ClientECGSynthesizer {
  private fs: number = 250;

  private gaussian(t: number, center: number, width: number, amplitude: number): number {
    if (width <= 0) return 0;
    return amplitude * Math.exp(-Math.pow(t - center, 2) / (2 * Math.pow(width, 2)));
  }

  public synthesizeStrip(rhythmId: string, durationSec: number = 6.0): ECGStripResponse {
    const times: number[] = [];
    const voltages: number[] = [];
    const rPeaks: number[] = [];
    const totalSamples = Math.floor(durationSec * this.fs);

    if (rhythmId === 'asystole') {
      for (let i = 0; i < totalSamples; i++) {
        const t = i / this.fs;
        const v = 0.025 * Math.sin(2 * Math.PI * 0.25 * t) + (Math.random() - 0.5) * 0.02;
        times.push(Number(t.toFixed(4)));
        voltages.push(Number(v.toFixed(4)));
      }
      return {
        rhythm_id: rhythmId,
        duration_seconds: durationSec,
        sampling_rate: this.fs,
        times,
        voltages,
        r_peak_indices: [],
        heart_rate_bpm: 0,
        lead: 'II'
      };
    }

    if (rhythmId === 'ventricular_fibrillation') {
      for (let i = 0; i < totalSamples; i++) {
        const t = i / this.fs;
        const freq1 = 4.2 + 0.8 * Math.sin(t * 1.5);
        const freq2 = 6.8 + 1.2 * Math.cos(t * 2.1);
        const amp = 0.45 + 0.25 * Math.sin(t * 0.9);
        const v = amp * (0.55 * Math.sin(2 * Math.PI * freq1 * t) + 0.35 * Math.sin(2 * Math.PI * freq2 * t)) + (Math.random() - 0.5) * 0.05;
        times.push(Number(t.toFixed(4)));
        voltages.push(Number(v.toFixed(4)));
      }
      return {
        rhythm_id: rhythmId,
        duration_seconds: durationSec,
        sampling_rate: this.fs,
        times,
        voltages,
        r_peak_indices: [],
        heart_rate_bpm: 350,
        lead: 'II'
      };
    }

    // Default parameters for standard rhythms
    let bpm = 72;
    let hasP = true;
    let pInverted = false;
    let pSpike = false;
    let vSpike = false;
    let wideQrs = false;
    let prInterval = 0.16;

    if (rhythmId === 'sinus_bradycardia') bpm = 48;
    else if (rhythmId === 'sinus_tachycardia') { bpm = 128; prInterval = 0.13; }
    else if (rhythmId === 'svt') { bpm = 185; hasP = false; }
    else if (rhythmId === 'paced_atrial') { bpm = 70; pSpike = true; }
    else if (rhythmId === 'first_degree_avb') { bpm = 68; prInterval = 0.26; }
    else if (rhythmId === 'junctional_rhythm') { bpm = 46; pInverted = true; prInterval = 0.08; }
    else if (rhythmId === 'accelerated_junctional') { bpm = 78; pInverted = true; prInterval = 0.08; }
    else if (rhythmId === 'junctional_tachycardia') { bpm = 130; pInverted = true; prInterval = 0.07; }
    else if (rhythmId === 'idioventricular') { bpm = 30; hasP = false; wideQrs = true; }
    else if (rhythmId === 'accelerated_ivr') { bpm = 80; hasP = false; wideQrs = true; }
    else if (rhythmId === 'ventricular_tachycardia') { bpm = 170; hasP = false; wideQrs = true; }
    else if (rhythmId === 'paced_ventricular') { bpm = 70; hasP = false; vSpike = true; wideQrs = true; }

    let currentT = 0;
    let beatIdx = 0;

    while (currentT < durationSec) {
      beatIdx++;
      let rr = 60.0 / bpm;
      let beatWide = wideQrs;
      let beatHasP = hasP;
      let beatPInv = pInverted;
      let beatPR = prInterval;

      let beatDropped = false;
      let pAmpCustom: number | null = null;

      // Special variations for arrhythmic rhythms
      if (rhythmId === 'atrial_fibrillation') {
        rr = 0.38 + Math.random() * 0.40;
        beatHasP = false;
      } else if (rhythmId === 'atrial_flutter') {
        rr = 0.40; // 150 bpm (2:1 of 300)
        beatHasP = false;
      } else if (rhythmId === 'sinus_arrhythmia') {
        const breath = Math.sin((2 * Math.PI * currentT) / 4.0);
        rr = 0.85 + 0.20 * breath;
      } else if (rhythmId === 'nsr_with_pac') {
        if (beatIdx === 3) {
          rr = 0.52;
          beatPR = 0.13;
          pAmpCustom = 0.24;
        } else if (beatIdx === 4) {
          rr = 0.98;
        } else {
          rr = 0.80;
        }
      } else if (rhythmId === 'nsr_with_pjc') {
        if (beatIdx === 3) {
          rr = 0.52;
          beatPInv = true;
          beatPR = 0.09;
        } else if (beatIdx === 4) {
          rr = 1.08;
        } else {
          rr = 0.80;
        }
      } else if (rhythmId === 'nsr_with_pvc') {
        if (beatIdx === 3) {
          rr = 0.50;
          beatHasP = false;
          beatWide = true;
        } else if (beatIdx === 4) {
          rr = 1.10;
        } else {
          rr = 0.80;
        }
      } else if (rhythmId === 'third_degree_avb') {
        rr = 1.85; // ~32 bpm
        beatHasP = false;
        beatWide = true;
      } else if (rhythmId === 'second_degree_avb_2to1') {
        rr = 1.50; // ~40 bpm
      } else if (rhythmId === 'second_degree_avb_type1') {
        const step = (beatIdx - 1) % 4;
        rr = 0.80;
        if (step === 0) beatPR = 0.16;
        else if (step === 1) beatPR = 0.24;
        else if (step === 2) beatPR = 0.32;
        else if (step === 3) {
          beatDropped = true; // Dropped QRS
        }
      } else if (rhythmId === 'second_degree_avb_type2') {
        const step = (beatIdx - 1) % 3;
        rr = 0.85;
        beatWide = true;
        beatPR = 0.18;
        if (step === 2) {
          beatDropped = true; // Sudden non-conducted P wave
        }
      } else if (rhythmId === 'sinus_exit_block') {
        rr = 0.85;
        if (beatIdx === 3) {
          rr = 0.85; // dropped beat cycle
          beatHasP = false;
          beatDropped = true;
        }
      } else if (rhythmId === 'sinus_arrest') {
        if (beatIdx === 2) {
          rr = 2.45; // 2.45s pause
          beatHasP = false;
          beatDropped = true;
        } else {
          rr = 0.80;
        }
      } else if (rhythmId === 'wandering_pacemaker') {
        const pConfigs = [
          { amp: 0.18, inv: false, pr: 0.16, r: 0.85 },
          { amp: 0.07, inv: false, pr: 0.12, r: 0.90 },
          { amp: -0.14, inv: true, pr: 0.10, r: 0.80 },
          { amp: 0.22, inv: false, pr: 0.18, r: 0.95 },
        ];
        const cfg = pConfigs[(beatIdx - 1) % 4];
        pAmpCustom = cfg.amp;
        beatPInv = cfg.inv;
        beatPR = cfg.pr;
        rr = cfg.r;
      }

      const numSamples = Math.floor(rr * this.fs);
      const rPeakTime = currentT + Math.max(0.20, beatPR + 0.06);
      const pCenter = rPeakTime - beatPR;
      const qCenter = rPeakTime - 0.025;
      const sCenter = rPeakTime + 0.030;
      const tCenter = rPeakTime + (beatWide ? 0.35 : 0.28);

      for (let i = 0; i < numSamples; i++) {
        const t = currentT + i / this.fs;
        if (t >= durationSec) break;

        let v = 0;

        // Spikes
        if (pSpike && Math.abs(t - (pCenter - 0.035)) < 1.5 / this.fs) v += 1.6;
        if (vSpike && Math.abs(t - (rPeakTime - 0.025)) < 1.5 / this.fs) v += 1.8;

        // P wave
        if (beatHasP) {
          const pAmp = pAmpCustom !== null ? pAmpCustom : (beatPInv ? -0.16 : 0.16);
          v += this.gaussian(t, pCenter, 0.045, pAmp);
        }

        if (!beatDropped) {
          // Q wave
          v += this.gaussian(t, qCenter, 0.015, -0.15);

          // R wave
          const rVal = this.gaussian(t, rPeakTime, beatWide ? 0.055 : 0.022, beatWide ? 1.10 : 1.25);
          v += rVal;

          // S wave
          v += this.gaussian(t, sCenter, beatWide ? 0.060 : 0.020, beatWide ? -0.65 : -0.32);

          // T wave
          v += this.gaussian(t, tCenter, beatWide ? 0.090 : 0.075, beatWide ? -0.45 : 0.32);
        }

        // Atrial fibrillation f-waves
        if (rhythmId === 'atrial_fibrillation') {
          v += 0.08 * Math.sin(2 * Math.PI * 6.5 * t) + 0.05 * Math.sin(2 * Math.PI * 8.2 * t + 1.2);
        }
        // Atrial flutter sawtooth F-waves
        if (rhythmId === 'atrial_flutter') {
          const fPhase = (t % 0.20) / 0.20;
          v += -0.22 * (2 * (fPhase - Math.floor(fPhase + 0.5)));
        }

        // Third degree AV block independent P-waves
        if (rhythmId === 'third_degree_avb') {
          const pCycle = t % 0.80;
          if (pCycle < 0.20) {
            v += this.gaussian(pCycle, 0.10, 0.045, 0.16);
          }
        }

        // 2:1 AV block blocked P-wave
        if (rhythmId === 'second_degree_avb_2to1') {
          const blockedPTime = pCenter + 0.75;
          v += this.gaussian(t, blockedPTime, 0.045, 0.16);
        }

        // Physiological micro-noise
        v += (Math.random() - 0.5) * 0.025;

        const idx = voltages.length;
        times.push(Number(t.toFixed(4)));
        voltages.push(Number(v.toFixed(4)));

        if (!beatDropped && Math.abs(t - rPeakTime) < 0.8 / this.fs) {
          rPeaks.push(idx);
        }
      }

      currentT += rr;
    }

    return {
      rhythm_id: rhythmId,
      duration_seconds: durationSec,
      sampling_rate: this.fs,
      times,
      voltages,
      r_peak_indices: rPeaks,
      heart_rate_bpm: rPeaks.length > 0 ? Math.round((rPeaks.length / durationSec) * 60) : (rhythmId === 'asystole' ? 0 : bpm),
      lead: 'II'
    };
  }
}

export const clientSynthesizer = new ClientECGSynthesizer();
