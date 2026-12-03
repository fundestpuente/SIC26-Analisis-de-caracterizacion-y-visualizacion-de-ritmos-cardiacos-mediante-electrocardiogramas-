import React, { useState, useRef, useEffect } from 'react';

interface CaliperProps {
  active: boolean;
  width: number;
  height: number;
  timeSpanSeconds?: number;
}

export const CaliperTool: React.FC<CaliperProps> = ({
  active,
  width,
  height,
  timeSpanSeconds = 6.0,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [p1, setP1] = useState<{ x: number; y: number }>({ x: width * 0.35, y: height * 0.45 });
  const [p2, setP2] = useState<{ x: number; y: number }>({ x: width * 0.55, y: height * 0.45 });
  const [dragging, setDragging] = useState<'p1' | 'p2' | 'both' | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; p1Init: { x: number; y: number }; p2Init: { x: number; y: number } } | null>(null);

  useEffect(() => {
    // Update caliper default positions when dimensions change
    setP1({ x: width * 0.35, y: height * 0.45 });
    setP2({ x: width * 0.55, y: height * 0.45 });
  }, [width, height]);

  // Global mousemove and mouseup listeners during dragging
  useEffect(() => {
    if (!dragging) return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const curX = e.clientX - rect.left;
      const curY = e.clientY - rect.top;
      const dx = curX - dragStartRef.current.x;
      const dy = curY - dragStartRef.current.y;

      if (dragging === 'p1') {
        setP1({
          x: Math.max(0, Math.min(width, dragStartRef.current.p1Init.x + dx)),
          y: Math.max(0, Math.min(height, dragStartRef.current.p1Init.y + dy)),
        });
      } else if (dragging === 'p2') {
        setP2({
          x: Math.max(0, Math.min(width, dragStartRef.current.p2Init.x + dx)),
          y: Math.max(0, Math.min(height, dragStartRef.current.p2Init.y + dy)),
        });
      } else if (dragging === 'both') {
        const wSpan = dragStartRef.current.p2Init.x - dragStartRef.current.p1Init.x;
        const newP1X = Math.max(0, Math.min(width - Math.abs(wSpan), dragStartRef.current.p1Init.x + dx));
        const newP2X = newP1X + wSpan;
        setP1({ x: newP1X, y: Math.max(0, Math.min(height, dragStartRef.current.p1Init.y + dy)) });
        setP2({ x: newP2X, y: Math.max(0, Math.min(height, dragStartRef.current.p2Init.y + dy)) });
      }
    };

    const handleWindowMouseUp = () => {
      setDragging(null);
      dragStartRef.current = null;
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [dragging, width, height]);

  if (!active) return null;

  // Electrophysiological calculation:
  // Total canvas width represents timeSpanSeconds (e.g. 6.0 seconds = 6000 ms)
  const dtMs = Math.abs(p2.x - p1.x) * (timeSpanSeconds * 1000 / width);
  const calculatedBpm = dtMs > 20 ? Math.round(60000 / dtMs) : 0;

  // Standard medical calibration: total canvas height ~ 4.0 mV (+/- 2.0 mV centered)
  const mvPerPixel = 4.0 / height;
  const dvMv = Math.abs(p2.y - p1.y) * mvPerPixel;

  const handleMouseDown = (e: React.MouseEvent, target: 'p1' | 'p2' | 'both') => {
    e.stopPropagation();
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const curX = e.clientX - rect.left;
    const curY = e.clientY - rect.top;
    setDragging(target);
    dragStartRef.current = {
      x: curX,
      y: curY,
      p1Init: { ...p1 },
      p2Init: { ...p2 },
    };
  };

  const midX = (p1.x + p2.x) / 2;
  const topY = Math.min(p1.y, p2.y) - 30;

  return (
    <svg
      ref={svgRef}
      className="absolute inset-0 z-30 pointer-events-auto cursor-crosshair select-none"
      width={width}
      height={height}
    >
      {/* Background connector bar */}
      <line
        x1={p1.x}
        y1={p1.y}
        x2={p2.x}
        y2={p2.y}
        stroke="#0284C7"
        strokeWidth="2.5"
        strokeDasharray="4 2"
        className="cursor-move"
        onMouseDown={(e) => handleMouseDown(e, 'both')}
      />

      {/* Point 1: Left Caliper Line */}
      <line
        x1={p1.x}
        y1={0}
        x2={p1.x}
        y2={height}
        stroke="#0284C7"
        strokeWidth="1.5"
        opacity="0.8"
      />
      <circle
        cx={p1.x}
        cy={p1.y}
        r={7}
        fill="#0284C7"
        stroke="#FFFFFF"
        strokeWidth={2}
        className="cursor-ew-resize transition-all"
        onMouseDown={(e) => handleMouseDown(e, 'p1')}
      />

      {/* Point 2: Right Caliper Line */}
      <line
        x1={p2.x}
        y1={0}
        x2={p2.x}
        y2={height}
        stroke="#0284C7"
        strokeWidth="1.5"
        opacity="0.8"
      />
      <circle
        cx={p2.x}
        cy={p2.y}
        r={7}
        fill="#0284C7"
        stroke="#FFFFFF"
        strokeWidth={2}
        className="cursor-ew-resize transition-all"
        onMouseDown={(e) => handleMouseDown(e, 'p2')}
      />

      {/* Caliper HUD readout pill */}
      <foreignObject
        x={Math.max(10, Math.min(width - 240, midX - 110))}
        y={Math.max(10, topY)}
        width="220"
        height="64"
        className="pointer-events-none"
      >
        <div className="bg-slate-900/90 backdrop-blur-xs text-white text-[11px] font-mono px-3 py-1.5 rounded-lg shadow-lg border border-slate-700 flex flex-col gap-0.5">
          <div className="flex justify-between items-center text-sky-400 font-semibold">
            <span>Intervalo Δt:</span>
            <span>{Math.round(dtMs)} ms</span>
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>FC Calculada (60/RR):</span>
            <span className="text-emerald-400 font-bold">{calculatedBpm} lpm</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 text-[10px]">
            <span>Amplitud ΔV:</span>
            <span>{dvMv.toFixed(2)} mV</span>
          </div>
        </div>
      </foreignObject>
    </svg>
  );
};
