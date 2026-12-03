import React, { useRef, useEffect, useState } from 'react';
import { GridMode, ECGStripResponse, GameChallenge } from '../../types/ecg';

interface StaticCanvasProps {
  stripData: ECGStripResponse | GameChallenge;
  gridMode: GridMode;
  height?: number;
}

export const StaticECGCanvas: React.FC<StaticCanvasProps> = ({
  stripData,
  gridMode,
  height = 280,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState<number>(800);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setWidth(containerRef.current.clientWidth);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPaper = gridMode === 'paper';
    ctx.fillStyle = isPaper ? '#FFF5F5' : '#F8FAFC';
    ctx.fillRect(0, 0, width, height);

    // Minor grid: 1 mm (~7.5 px)
    const minorStep = 7.5;
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = isPaper ? '#FECDD3' : '#E2E8F0';

    ctx.beginPath();
    for (let x = 0; x <= width; x += minorStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += minorStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Major grid: 5 mm (37.5 px)
    const majorStep = minorStep * 5;
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = isPaper ? '#FDA4AF' : '#CBD5E1';

    ctx.beginPath();
    for (let x = 0; x <= width; x += majorStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += majorStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Standard 3-Second Marks at top edge (for 6-second heart rate rule)
    ctx.fillStyle = isPaper ? '#BE123C' : '#0284C7';
    ctx.font = '10px JetBrains Mono, monospace';

    // Mark at 3.0s (midpoint)
    const midX = width / 2;
    ctx.fillRect(midX - 1.5, 0, 3, 10);
    ctx.fillText('3 SEC', midX - 14, 22);

    // Mark at 6.0s (end)
    ctx.fillRect(width - 4, 0, 3, 10);
    ctx.fillText('6 SEC', width - 38, 22);

    // Standard Calibration Pulse at x = 15 px (1 mV square wave of 0.20s duration)
    const centerY = height / 2;
    const pixelsPerMv = (height * 0.40) / 1.5;
    const calibWidth = majorStep; // 0.20s = 5mm = 1 big box
    const calibHeight = pixelsPerMv * 1.0; // 1 mV = 10mm = 2 big boxes

    ctx.lineWidth = 2.0;
    ctx.strokeStyle = isPaper ? '#0F172A' : '#0369A1';
    ctx.beginPath();
    ctx.moveTo(10, centerY);
    ctx.lineTo(20, centerY);
    ctx.lineTo(20, centerY - calibHeight);
    ctx.lineTo(20 + calibWidth, centerY - calibHeight);
    ctx.lineTo(20 + calibWidth, centerY);
    ctx.lineTo(35 + calibWidth, centerY);
    ctx.stroke();

    // Calibration label
    ctx.fillStyle = isPaper ? '#475569' : '#64748B';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.fillText('1 mV / 0.2s', 15, centerY - calibHeight - 4);

    // Render ECG Waveform
    const { times, voltages, r_peak_indices, duration_seconds } = stripData;
    if (!voltages || voltages.length === 0) return;

    // Start wave after calibration pulse (at x = 65 px)
    const waveStartX = 65;
    const usableWidth = width - waveStartX - 15;

    ctx.beginPath();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = isPaper ? '#0F172A' : '#0284C7';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < voltages.length; i++) {
      const x = waveStartX + (times[i] / duration_seconds) * usableWidth;
      const y = centerY - (voltages[i] * pixelsPerMv);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Draw R-peak markers and clinical 6-second count
    if (r_peak_indices && r_peak_indices.length > 0) {
      r_peak_indices.forEach((rIdx, num) => {
        if (rIdx < times.length && rIdx < voltages.length) {
          const rx = waveStartX + (times[rIdx] / duration_seconds) * usableWidth;
          const ry = centerY - (voltages[rIdx] * pixelsPerMv);

          // Small red diamond/circle marker
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(rx, ry - 7, 3, 0, Math.PI * 2);
          ctx.fill();

          // Peak index
          ctx.fillStyle = '#881337';
          ctx.font = '9px JetBrains Mono, monospace';
          ctx.fillText(`R${num + 1}`, rx - 6, ry - 13);
        }
      });

      // Bottom banner: 6-second heart rate rule
      const rCount = r_peak_indices.length;
      const ruleBpm = rCount * 10;
      ctx.fillStyle = isPaper ? '#0F172A' : '#1E293B';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(
        `Regla de los 6 Segundos: ${rCount} complejos QRS × 10 = ~${ruleBpm} lpm`,
        waveStartX,
        height - 12
      );
    }
  }, [stripData, gridMode, width, height]);

  return (
    <div ref={containerRef} className="relative w-full rounded-xl overflow-hidden ecg-paper-shadow border border-slate-200">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block w-full h-[280px]"
      />
    </div>
  );
};
