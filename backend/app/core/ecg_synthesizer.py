"""
ECG Signal Synthesizer Engine
Generates mathematically precise Lead II electrocardiogram signals
for 27 cardiac rhythms based on physiological parameters.
"""

import math
import random
from typing import Dict, List, Tuple, Any

class ECGSynthesizer:
    def __init__(self, sampling_rate: int = 250):
        self.fs = sampling_rate  # Samples per second (250 Hz)

    def _gaussian_wave(self, t: float, center: float, width: float, amplitude: float) -> float:
        """Helper to generate a Gaussian wave component (P, Q, R, S, T waves)."""
        if width <= 0:
            return 0.0
        return amplitude * math.exp(-((t - center) ** 2) / (2 * (width ** 2)))

    def _generate_normal_beat(
        self,
        t_offset: float,
        duration: float,
        p_amp: float = 0.16,
        p_width: float = 0.045,
        pr_interval: float = 0.16,
        q_amp: float = -0.15,
        q_width: float = 0.015,
        r_amp: float = 1.25,
        r_width: float = 0.022,
        s_amp: float = -0.32,
        s_width: float = 0.020,
        st_elevation: float = 0.0,
        t_amp: float = 0.32,
        t_width: float = 0.075,
        has_p: bool = True,
        p_inverted: bool = False,
        p_spike: bool = False,
        v_spike: bool = False,
        wide_qrs: bool = False,
    ) -> List[Tuple[float, float, bool]]:
        """
        Generates samples for a single cardiac cycle.
        Returns list of (time, voltage_mv, is_r_peak).
        """
        samples: List[Tuple[float, float, bool]] = []
        num_samples = int(duration * self.fs)

        # Center points relative to t_offset
        r_peak_time = t_offset + max(0.20, pr_interval + 0.06)

        p_center = r_peak_time - pr_interval
        q_center = r_peak_time - 0.025
        s_center = r_peak_time + 0.030
        t_center = r_peak_time + (0.28 if not wide_qrs else 0.35)

        # If QRS is wide (e.g., PVC or ventricular pacing)
        if wide_qrs:
            r_width = 0.055
            s_width = 0.060
            s_amp = -0.65
            r_amp = 1.10
            t_amp = -0.45  # Discordant T-wave
            t_width = 0.090

        actual_p_amp = -abs(p_amp) if p_inverted else p_amp

        for i in range(num_samples):
            t = t_offset + i / self.fs
            v = 0.0
            is_r = False

            # Pacing spikes
            if p_spike and abs(t - (p_center - 0.035)) < (1.5 / self.fs):
                v += 1.6
            if v_spike and abs(t - (r_peak_time - 0.025)) < (1.5 / self.fs):
                v += 1.8

            # P wave
            if has_p:
                v += self._gaussian_wave(t, p_center, p_width, actual_p_amp)

            # Q wave
            v += self._gaussian_wave(t, q_center, q_width, q_amp)

            # R wave
            r_val = self._gaussian_wave(t, r_peak_time, r_width, r_amp)
            v += r_val
            if abs(t - r_peak_time) < (0.8 / self.fs):
                is_r = True

            # S wave
            v += self._gaussian_wave(t, s_center, s_width, s_amp)

            # ST segment shift
            if r_peak_time + 0.05 <= t <= t_center - 0.04:
                v += st_elevation

            # T wave
            v += self._gaussian_wave(t, t_center, t_width, t_amp)

            # Physiological micro-noise (0.015 mV)
            v += random.gauss(0, 0.012)

            samples.append((round(t, 4), round(v, 4), is_r))

        return samples

    def synthesize_strip(self, rhythm_id: str, duration_sec: float = 6.0) -> Dict[str, Any]:
        """
        Synthesizes a 6-second strip (or custom duration) for any of the 27 rhythms.
        Returns:
            {
                "rhythm_id": rhythm_id,
                "duration_seconds": duration_sec,
                "sampling_rate": self.fs,
                "times": [...],
                "voltages": [...],
                "r_peak_indices": [...],
                "heart_rate_bpm": measured_bpm,
                "lead": "II"
            }
        """
        times: List[float] = []
        voltages: List[float] = []
        r_peaks: List[int] = []

        # Handlers for specific rhythms
        if rhythm_id == "asystole":
            total_samples = int(duration_sec * self.fs)
            for i in range(total_samples):
                t = i / self.fs
                # Subtle baseline respiration wander + micro-noise (<0.04 mV)
                v = 0.025 * math.sin(2 * math.pi * 0.25 * t) + random.gauss(0, 0.010)
                times.append(round(t, 4))
                voltages.append(round(v, 4))
            return {
                "rhythm_id": rhythm_id,
                "duration_seconds": duration_sec,
                "sampling_rate": self.fs,
                "times": times,
                "voltages": voltages,
                "r_peak_indices": [],
                "heart_rate_bpm": 0,
                "lead": "II",
            }

        elif rhythm_id == "ventricular_fibrillation":
            total_samples = int(duration_sec * self.fs)
            phase = 0.0
            for i in range(total_samples):
                t = i / self.fs
                # Chaotic summation of 4-7 asynchronous sinusoidal frequencies with random drift
                freq1 = 4.2 + 0.8 * math.sin(t * 1.5)
                freq2 = 6.8 + 1.2 * math.cos(t * 2.1)
                freq3 = 9.5 + 1.5 * math.sin(t * 3.7)
                amp_envelope = 0.45 + 0.25 * math.sin(t * 0.9)

                v = amp_envelope * (
                    0.55 * math.sin(2 * math.pi * freq1 * t + phase)
                    + 0.35 * math.sin(2 * math.pi * freq2 * t)
                    + 0.20 * math.sin(2 * math.pi * freq3 * t)
                ) + random.gauss(0, 0.035)

                times.append(round(t, 4))
                voltages.append(round(v, 4))
            return {
                "rhythm_id": rhythm_id,
                "duration_seconds": duration_sec,
                "sampling_rate": self.fs,
                "times": times,
                "voltages": voltages,
                "r_peak_indices": [],
                "heart_rate_bpm": 360,
                "lead": "II",
            }

        elif rhythm_id == "atrial_fibrillation":
            # Chaotic f-waves + irregular R-R intervals (mean ~115 bpm)
            current_t = 0.0
            while current_t < duration_sec:
                # Irregular RR interval between 0.38s and 0.85s
                rr = random.uniform(0.38, 0.78)
                beat_samples = self._generate_normal_beat(
                    t_offset=current_t,
                    duration=rr,
                    has_p=False,  # No organized P-waves
                    r_amp=random.uniform(1.05, 1.40),
                )
                for t, v, is_r in beat_samples:
                    if t >= duration_sec:
                        break
                    # Add fibrillatory baseline f-waves (350-500 Hz simulated by sum of fast sine waves)
                    f_wave = 0.08 * math.sin(2 * math.pi * 6.5 * t) + 0.05 * math.sin(2 * math.pi * 8.2 * t + 1.2)
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(round(v + f_wave, 4))
                    if is_r:
                        r_peaks.append(idx)
                current_t += rr

        elif rhythm_id == "atrial_flutter":
            # Sawtooth F-waves at 300 bpm (0.2s period), 2:1 conduction -> 150 bpm (RR = 0.4s)
            current_t = 0.0
            rr = 0.40  # 150 bpm
            while current_t < duration_sec:
                beat_samples = self._generate_normal_beat(
                    t_offset=current_t,
                    duration=rr,
                    has_p=False,
                    r_amp=1.25,
                )
                for t, v, is_r in beat_samples:
                    if t >= duration_sec:
                        break
                    # Lead II inverted sawtooth wave: negative slope with sharp upstroke
                    f_phase = (t % 0.20) / 0.20
                    sawtooth = -0.22 * (2 * (f_phase - math.floor(f_phase + 0.5)))
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(round(v + sawtooth, 4))
                    if is_r:
                        r_peaks.append(idx)
                current_t += rr

        elif rhythm_id == "third_degree_avb":
            # Complete AV dissociation: Atrial rate ~75 bpm (P-P = 0.80s), Ventricular rate ~32 bpm (R-R = 1.875s)
            total_samples = int(duration_sec * self.fs)
            v_signal = [0.0] * total_samples
            t_signal = [round(i / self.fs, 4) for i in range(total_samples)]

            # Generate independent P waves
            p_period = 0.80
            p_time = 0.20
            while p_time < duration_sec:
                p_center_idx = int(p_time * self.fs)
                for di in range(-int(0.08 * self.fs), int(0.08 * self.fs)):
                    idx = p_center_idx + di
                    if 0 <= idx < total_samples:
                        t = t_signal[idx]
                        v_signal[idx] += self._gaussian_wave(t, p_time, 0.045, 0.16)
                p_time += p_period

            # Generate independent wide QRS ventricular complexes
            v_period = 1.85  # ~32 bpm
            v_time = 0.60
            while v_time < duration_sec:
                v_center_idx = int(v_time * self.fs)
                r_peaks.append(v_center_idx)
                for di in range(-int(0.35 * self.fs), int(0.45 * self.fs)):
                    idx = v_center_idx + di
                    if 0 <= idx < total_samples:
                        t = t_signal[idx]
                        # Wide QRS and discordant T
                        v_signal[idx] += self._gaussian_wave(t, v_time, 0.055, 1.15)  # Wide R
                        v_signal[idx] += self._gaussian_wave(t, v_time + 0.06, 0.065, -0.65)  # Deep S
                        v_signal[idx] += self._gaussian_wave(t, v_time + 0.32, 0.090, -0.42)  # Discordant T
                v_time += v_period

            for i in range(total_samples):
                v_signal[i] += random.gauss(0, 0.012)
            times = t_signal
            voltages = [round(x, 4) for x in v_signal]

        elif rhythm_id == "second_degree_avb_type1":
            # Mobitz I (Wenckebach): PR prolongs over cycles then drops QRS
            current_t = 0.0
            cycle = 0
            pr_values = [0.16, 0.24, 0.32]
            while current_t < duration_sec:
                step = cycle % 4
                cycle += 1
                if step < 3:
                    # Conducted beat with increasing PR
                    pr = pr_values[step]
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.80,
                        pr_interval=pr,
                        r_amp=1.20,
                    )
                    for t, v, is_r in beat:
                        if t >= duration_sec:
                            break
                        idx = len(voltages)
                        times.append(t)
                        voltages.append(v)
                        if is_r:
                            r_peaks.append(idx)
                    current_t += 0.80
                else:
                    # Dropped beat: P wave occurs with NO QRS
                    p_time = current_t + 0.20
                    num_samples = int(0.80 * self.fs)
                    for i in range(num_samples):
                        t = current_t + i / self.fs
                        if t >= duration_sec:
                            break
                        v = self._gaussian_wave(t, p_time, 0.045, 0.16) + random.gauss(0, 0.012)
                        times.append(round(t, 4))
                        voltages.append(round(v, 4))
                    current_t += 0.80

        elif rhythm_id == "second_degree_avb_type2":
            # Mobitz II: Fixed PR, sudden non-conducted P wave (e.g. 3:2 pattern)
            current_t = 0.0
            beat_count = 0
            while current_t < duration_sec:
                beat_count += 1
                if beat_count % 3 != 0:
                    # Normal conducted beat with wide QRS (infranodal typical)
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.85,
                        pr_interval=0.18,
                        wide_qrs=True,
                    )
                    for t, v, is_r in beat:
                        if t >= duration_sec:
                            break
                        idx = len(voltages)
                        times.append(t)
                        voltages.append(v)
                        if is_r:
                            r_peaks.append(idx)
                    current_t += 0.85
                else:
                    # Blocked P wave
                    p_time = current_t + 0.20
                    num_samples = int(0.85 * self.fs)
                    for i in range(num_samples):
                        t = current_t + i / self.fs
                        if t >= duration_sec:
                            break
                        v = self._gaussian_wave(t, p_time, 0.045, 0.16) + random.gauss(0, 0.012)
                        times.append(round(t, 4))
                        voltages.append(round(v, 4))
                    current_t += 0.85

        elif rhythm_id == "second_degree_avb_2to1":
            # 2:1 Conduction: 2 P waves per 1 QRS
            current_t = 0.0
            while current_t < duration_sec:
                # First P conducts
                p1_time = current_t + 0.15
                r_time = p1_time + 0.18
                t_time = r_time + 0.28
                # Second P blocks
                p2_time = p1_time + 0.75
                cycle_duration = 1.50  # ~40 bpm
                num_samples = int(cycle_duration * self.fs)
                for i in range(num_samples):
                    t = current_t + i / self.fs
                    if t >= duration_sec:
                        break
                    v = 0.0
                    v += self._gaussian_wave(t, p1_time, 0.045, 0.16)
                    r_val = self._gaussian_wave(t, r_time, 0.024, 1.25)
                    v += r_val
                    v += self._gaussian_wave(t, r_time + 0.03, 0.020, -0.30)
                    v += self._gaussian_wave(t, t_time, 0.075, 0.32)
                    v += self._gaussian_wave(t, p2_time, 0.045, 0.16)
                    v += random.gauss(0, 0.012)
                    idx = len(voltages)
                    times.append(round(t, 4))
                    voltages.append(round(v, 4))
                    if abs(t - r_time) < (0.8 / self.fs):
                        r_peaks.append(idx)
                current_t += cycle_duration

        elif rhythm_id == "sinus_exit_block":
            # Sudden dropped beat with pause exact multiple (2x) of P-P
            current_t = 0.0
            beat_count = 0
            while current_t < duration_sec:
                beat_count += 1
                rr = 0.85
                if beat_count == 3:
                    # Dropped beat -> pause of 2*rr (no P, no QRS)
                    num_samples = int(rr * self.fs)
                    for i in range(num_samples):
                        t = current_t + i / self.fs
                        if t >= duration_sec:
                            break
                        v = random.gauss(0, 0.012)
                        times.append(round(t, 4))
                        voltages.append(round(v, 4))
                    current_t += rr
                else:
                    beat = self._generate_normal_beat(t_offset=current_t, duration=rr)
                    for t, v, is_r in beat:
                        if t >= duration_sec:
                            break
                        idx = len(voltages)
                        times.append(t)
                        voltages.append(v)
                        if is_r:
                            r_peaks.append(idx)
                    current_t += rr

        elif rhythm_id == "sinus_arrest":
            # Prolonged pause (>2.2s) that is not an integer multiple
            current_t = 0.0
            beat_count = 0
            while current_t < duration_sec:
                beat_count += 1
                if beat_count == 2:
                    pause = 2.45
                    num_samples = int(pause * self.fs)
                    for i in range(num_samples):
                        t = current_t + i / self.fs
                        if t >= duration_sec:
                            break
                        v = random.gauss(0, 0.012)
                        times.append(round(t, 4))
                        voltages.append(round(v, 4))
                    current_t += pause
                else:
                    rr = 0.80
                    beat = self._generate_normal_beat(t_offset=current_t, duration=rr)
                    for t, v, is_r in beat:
                        if t >= duration_sec:
                            break
                        idx = len(voltages)
                        times.append(t)
                        voltages.append(v)
                        if is_r:
                            r_peaks.append(idx)
                    current_t += rr

        elif rhythm_id == "nsr_with_pac":
            # Normal rhythm with premature PAC and non-compensatory pause
            current_t = 0.0
            beat_count = 0
            while current_t < duration_sec:
                beat_count += 1
                if beat_count == 3:
                    # PAC: short interval (0.50s), abnormal P wave morphology
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.52,
                        p_amp=0.24,
                        p_width=0.035,
                        pr_interval=0.13,
                    )
                elif beat_count == 4:
                    # Post-PAC pause (0.98s)
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.98,
                    )
                else:
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.80,
                    )
                for t, v, is_r in beat:
                    if t >= duration_sec:
                        break
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(v)
                    if is_r:
                        r_peaks.append(idx)
                current_t += (0.52 if beat_count == 3 else (0.98 if beat_count == 4 else 0.80))

        elif rhythm_id == "nsr_with_pjc":
            # Normal rhythm with premature junctional beat (inverted P, narrow QRS)
            current_t = 0.0
            beat_count = 0
            while current_t < duration_sec:
                beat_count += 1
                if beat_count == 3:
                    # PJC: short interval (0.50s), inverted P with short PR
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.52,
                        has_p=True,
                        p_inverted=True,
                        pr_interval=0.09,
                    )
                elif beat_count == 4:
                    # Compensatory pause (1.08s)
                    beat = self._generate_normal_beat(t_offset=current_t, duration=1.08)
                else:
                    beat = self._generate_normal_beat(t_offset=current_t, duration=0.80)
                for t, v, is_r in beat:
                    if t >= duration_sec:
                        break
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(v)
                    if is_r:
                        r_peaks.append(idx)
                current_t += (0.52 if beat_count == 3 else (1.08 if beat_count == 4 else 0.80))

        elif rhythm_id == "nsr_with_pvc":
            # Normal rhythm with premature wide bizarre PVC and full compensatory pause
            current_t = 0.0
            beat_count = 0
            while current_t < duration_sec:
                beat_count += 1
                if beat_count == 3:
                    # Premature ventricular complex (no P, wide QRS, discordant T)
                    beat = self._generate_normal_beat(
                        t_offset=current_t,
                        duration=0.50,
                        has_p=False,
                        wide_qrs=True,
                    )
                elif beat_count == 4:
                    # Full compensatory pause (1.10s)
                    beat = self._generate_normal_beat(t_offset=current_t, duration=1.10)
                else:
                    beat = self._generate_normal_beat(t_offset=current_t, duration=0.80)
                for t, v, is_r in beat:
                    if t >= duration_sec:
                        break
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(v)
                    if is_r:
                        r_peaks.append(idx)
                current_t += (0.50 if beat_count == 3 else (1.10 if beat_count == 4 else 0.80))

        elif rhythm_id == "sinus_arrhythmia":
            # Cyclic variation of RR with respiration
            current_t = 0.0
            while current_t < duration_sec:
                # Oscillates between 0.65s (92 bpm) and 1.05s (57 bpm) over a 4-second breath cycle
                breath_phase = math.sin(2 * math.pi * current_t / 4.0)
                rr = 0.85 + 0.20 * breath_phase
                beat = self._generate_normal_beat(t_offset=current_t, duration=rr)
                for t, v, is_r in beat:
                    if t >= duration_sec:
                        break
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(v)
                    if is_r:
                        r_peaks.append(idx)
                current_t += rr

        elif rhythm_id == "wandering_pacemaker":
            # P wave morphology changes beat-to-beat
            current_t = 0.0
            beat_idx = 0
            p_configs = [
                {"amp": 0.18, "inv": False, "pr": 0.16},
                {"amp": 0.08, "inv": False, "pr": 0.12},
                {"amp": 0.14, "inv": True, "pr": 0.10},
                {"amp": 0.22, "inv": False, "pr": 0.18},
            ]
            while current_t < duration_sec:
                cfg = p_configs[beat_idx % len(p_configs)]
                beat_idx += 1
                rr = random.uniform(0.78, 0.95)
                beat = self._generate_normal_beat(
                    t_offset=current_t,
                    duration=rr,
                    p_amp=cfg["amp"],
                    p_inverted=cfg["inv"],
                    pr_interval=cfg["pr"],
                )
                for t, v, is_r in beat:
                    if t >= duration_sec:
                        break
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(v)
                    if is_r:
                        r_peaks.append(idx)
                current_t += rr

        else:
            # Standard parametric generator for regular rhythms
            config = self._get_rhythm_config(rhythm_id)
            rr = 60.0 / config["bpm"]
            current_t = 0.0
            while current_t < duration_sec:
                beat = self._generate_normal_beat(
                    t_offset=current_t,
                    duration=rr,
                    p_amp=config.get("p_amp", 0.16),
                    p_width=config.get("p_width", 0.045),
                    pr_interval=config.get("pr_interval", 0.16),
                    has_p=config.get("has_p", True),
                    p_inverted=config.get("p_inverted", False),
                    p_spike=config.get("p_spike", False),
                    v_spike=config.get("v_spike", False),
                    wide_qrs=config.get("wide_qrs", False),
                    st_elevation=config.get("st_elevation", 0.0),
                )
                for t, v, is_r in beat:
                    if t >= duration_sec:
                        break
                    idx = len(voltages)
                    times.append(t)
                    voltages.append(v)
                    if is_r:
                        r_peaks.append(idx)
                current_t += rr

        # Calculate actual measured heart rate
        measured_bpm = 0
        if len(r_peaks) >= 2:
            intervals = [
                times[r_peaks[i]] - times[r_peaks[i - 1]]
                for i in range(1, len(r_peaks))
                if (times[r_peaks[i]] - times[r_peaks[i - 1]]) > 0.15
            ]
            if intervals:
                avg_rr = sum(intervals) / len(intervals)
                measured_bpm = int(round(60.0 / avg_rr))
        elif rhythm_id == "ventricular_fibrillation":
            measured_bpm = 350

        return {
            "rhythm_id": rhythm_id,
            "duration_seconds": duration_sec,
            "sampling_rate": self.fs,
            "times": times,
            "voltages": voltages,
            "r_peak_indices": r_peaks,
            "heart_rate_bpm": measured_bpm,
            "lead": "II",
        }

    def _get_rhythm_config(self, rhythm_id: str) -> Dict[str, Any]:
        """Provides default electrophysiological parameters for standard rhythms."""
        configs = {
            "nsr": {"bpm": 72, "has_p": True, "pr_interval": 0.16},
            "sinus_bradycardia": {"bpm": 48, "has_p": True, "pr_interval": 0.17},
            "sinus_tachycardia": {"bpm": 128, "has_p": True, "pr_interval": 0.13},
            "svt": {"bpm": 185, "has_p": False, "st_elevation": -0.15},
            "paced_atrial": {"bpm": 70, "has_p": True, "p_spike": True, "pr_interval": 0.17},
            "first_degree_avb": {"bpm": 68, "has_p": True, "pr_interval": 0.26},
            "junctional_rhythm": {"bpm": 46, "has_p": True, "p_inverted": True, "pr_interval": 0.08},
            "accelerated_junctional": {"bpm": 78, "has_p": True, "p_inverted": True, "pr_interval": 0.08},
            "junctional_tachycardia": {"bpm": 130, "has_p": True, "p_inverted": True, "pr_interval": 0.07},
            "idioventricular": {"bpm": 30, "has_p": False, "wide_qrs": True},
            "accelerated_ivr": {"bpm": 80, "has_p": False, "wide_qrs": True},
            "ventricular_tachycardia": {"bpm": 170, "has_p": False, "wide_qrs": True},
            "paced_ventricular": {"bpm": 70, "has_p": False, "v_spike": True, "wide_qrs": True},
        }
        return configs.get(rhythm_id, {"bpm": 72, "has_p": True, "pr_interval": 0.16})
