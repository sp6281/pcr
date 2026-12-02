import React from 'react';
import { PcrStepId } from '../data/pcrData';

interface ThermalProfileChartProps {
  currentStepId: PcrStepId;
  denatureTemp: number;
  extensionProgress: number; // 0..10
  onSelectStep: (stepId: PcrStepId) => void;
}

export const ThermalProfileChart: React.FC<ThermalProfileChartProps> = ({
  currentStepId,
  denatureTemp,
  extensionProgress,
  onSelectStep,
}) => {
  // SVG coordinate space: width 420, height 138
  // Plot box: x from 42 to 404, y from 18 (100°C) to 110 (20°C)
  const tempToY = (temp: number) => {
    const clamped = Math.max(20, Math.min(100, temp));
    return 110 - ((clamped - 20) / 80) * 92;
  };

  // Thermal curve points for 1 full PCR cycle
  // Setup (25°C) -> Denature (95°C) -> Anneal (55°C) -> Extend (72°C)
  const curvePath = [
    `M 44 ${tempToY(25)}`,
    `L 82 ${tempToY(25)}`,
    `L 116 ${tempToY(95)}`,
    `L 196 ${tempToY(95)}`,
    `L 228 ${tempToY(55)}`,
    `L 296 ${tempToY(55)}`,
    `L 318 ${tempToY(72)}`,
    `L 398 ${tempToY(72)}`,
  ].join(' ');

  // Calculate active indicator dot position
  let activeX = 62;
  let activeTemp = 25;
  let activeColor = '#475569';

  switch (currentStepId) {
    case 'setup':
      activeX = 62;
      activeTemp = 25;
      activeColor = '#475569';
      break;
    case 'denature-heat': {
      const ratio = Math.max(0, Math.min(1, (denatureTemp - 25) / 70));
      activeX = 82 + ratio * (142 - 82);
      activeTemp = denatureTemp;
      activeColor = '#DC2626';
      break;
    }
    case 'denature-split':
      activeX = 176;
      activeTemp = 95;
      activeColor = '#DC2626';
      break;
    case 'anneal':
      activeX = 262;
      activeTemp = 55;
      activeColor = '#0284C7';
      break;
    case 'extend':
      activeX = 324 + (extensionProgress / 10) * 56;
      activeTemp = 72;
      activeColor = '#059669';
      break;
    case 'complete':
      activeX = 394;
      activeTemp = 72;
      activeColor = '#059669';
      break;
  }

  const activeY = tempToY(activeTemp);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center justify-between gap-4 mb-2">
        <div className="text-xs font-medium text-slate-700">
          Thermal Cycler Profile (1 Cycle)
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600">
          Current: <span className="font-semibold text-slate-900">{Math.round(activeTemp)} °C</span>
        </div>
      </div>

      <svg
        viewBox="0 0 420 138"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="PCR thermal cycler temperature versus time graph showing denaturation at 95 degrees Celsius, annealing at 55 degrees Celsius, and extension at 72 degrees Celsius"
      >
        {/* Horizontal temperature reference lines */}
        {[95, 72, 55, 25].map((t) => {
          const y = tempToY(t);
          return (
            <g key={t}>
              <line
                x1={42}
                y1={y}
                x2={404}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth={1}
                strokeDasharray={t === 25 ? undefined : '3 3'}
              />
              <text
                x={36}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 text-[9.5px] font-mono tabular-nums"
              >
                {t}°
              </text>
            </g>
          );
        })}

        {/* Stage shaded vertical zones (clickable) */}
        <rect
          x={116}
          y={14}
          width={80}
          height={96}
          fill="#DC2626"
          fillOpacity={currentStepId === 'denature-heat' || currentStepId === 'denature-split' ? 0.08 : 0.025}
          className="cursor-pointer transition-opacity"
          onClick={() => onSelectStep('denature-split')}
        />
        <rect
          x={228}
          y={14}
          width={68}
          height={96}
          fill="#0284C7"
          fillOpacity={currentStepId === 'anneal' ? 0.09 : 0.025}
          className="cursor-pointer transition-opacity"
          onClick={() => onSelectStep('anneal')}
        />
        <rect
          x={318}
          y={14}
          width={80}
          height={96}
          fill="#059669"
          fillOpacity={currentStepId === 'extend' || currentStepId === 'complete' ? 0.09 : 0.025}
          className="cursor-pointer transition-opacity"
          onClick={() => onSelectStep('extend')}
        />

        {/* Axes */}
        <line x1={42} y1={14} x2={42} y2={112} stroke="#94A3B8" strokeWidth={1.2} />
        <line x1={42} y1={112} x2={406} y2={112} stroke="#94A3B8" strokeWidth={1.2} />

        {/* Curve */}
        <path
          d={curvePath}
          fill="none"
          stroke="#334155"
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Stage Labels along bottom axis */}
        <text
          x={63}
          y={127}
          textAnchor="middle"
          className="fill-slate-500 text-[9.5px] font-medium cursor-pointer"
          onClick={() => onSelectStep('setup')}
        >
          Setup
        </text>
        <text
          x={156}
          y={127}
          textAnchor="middle"
          className="fill-[#B91C1C] text-[9.5px] font-semibold cursor-pointer"
          onClick={() => onSelectStep('denature-split')}
        >
          Denaturation
        </text>
        <text
          x={262}
          y={127}
          textAnchor="middle"
          className="fill-[#0369A1] text-[9.5px] font-semibold cursor-pointer"
          onClick={() => onSelectStep('anneal')}
        >
          Annealing
        </text>
        <text
          x={358}
          y={127}
          textAnchor="middle"
          className="fill-[#047857] text-[9.5px] font-semibold cursor-pointer"
          onClick={() => onSelectStep('extend')}
        >
          Extension
        </text>

        {/* Active temperature marker */}
        <line
          x1={activeX}
          y1={activeY}
          x2={activeX}
          y2={112}
          stroke={activeColor}
          strokeWidth={1.2}
          strokeDasharray="2 2"
        />
        <circle
          cx={activeX}
          cy={activeY}
          r={5.5}
          fill={activeColor}
          stroke="#FFFFFF"
          strokeWidth={2}
        />
      </svg>
    </div>
  );
};
