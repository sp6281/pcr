import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  ArrowRight,
  Thermometer,
  Check,
} from 'lucide-react';
import {
  BASE_COLORS,
  Base,
  PCR_STEPS,
  PRIMER_LENGTH,
  PcrStepId,
  TARGET_SEQUENCE,
} from '../data/pcrData';
import { ThermalProfileChart } from './ThermalProfileChart';

interface PcrSimulatorProps {
  completedCycles: number;
  onCompleteCycle: () => void;
  onGoToElectrophoresis: () => void;
}

const TOTAL_EXTENSION_BASES = TARGET_SEQUENCE.length - PRIMER_LENGTH; // 10 bases to extend per strand

export const PcrSimulator: React.FC<PcrSimulatorProps> = ({
  completedCycles,
  onCompleteCycle,
  onGoToElectrophoresis,
}) => {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [denatureTemp, setDenatureTemp] = useState<number>(95);
  const [forwardPrimerBound, setForwardPrimerBound] = useState<boolean>(false);
  const [reversePrimerBound, setReversePrimerBound] = useState<boolean>(false);
  const [extensionProgress, setExtensionProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedBaseInfo, setSelectedBaseInfo] = useState<{
    strand: 'Top (5′ → 3′)' | 'Bottom (3′ → 5′)';
    index: number;
    base: Base;
    hBonds: 2 | 3;
  } | null>(null);

  const currentStep = PCR_STEPS[stepIndex];

  // Sync interactive sub-states when user transitions between steps
  const goToStep = (nextIndex: number) => {
    const bounded = Math.max(0, Math.min(PCR_STEPS.length - 1, nextIndex));
    const targetId = PCR_STEPS[bounded].id;
    setStepIndex(bounded);
    setSelectedBaseInfo(null);

    if (targetId === 'setup') {
      setDenatureTemp(25);
      setForwardPrimerBound(false);
      setReversePrimerBound(false);
      setExtensionProgress(0);
    } else if (targetId === 'denature-heat') {
      setDenatureTemp(88);
      setForwardPrimerBound(false);
      setReversePrimerBound(false);
      setExtensionProgress(0);
    } else if (targetId === 'denature-split') {
      setDenatureTemp(95);
      setForwardPrimerBound(false);
      setReversePrimerBound(false);
      setExtensionProgress(0);
    } else if (targetId === 'anneal') {
      setDenatureTemp(55);
      setForwardPrimerBound(true);
      setReversePrimerBound(true);
      setExtensionProgress(0);
    } else if (targetId === 'extend') {
      setDenatureTemp(72);
      setForwardPrimerBound(true);
      setReversePrimerBound(true);
      setExtensionProgress(4);
    } else if (targetId === 'complete') {
      setDenatureTemp(72);
      setForwardPrimerBound(true);
      setReversePrimerBound(true);
      setExtensionProgress(TOTAL_EXTENSION_BASES);
    }
  };

  const selectStepById = (id: PcrStepId) => {
    const idx = PCR_STEPS.findIndex((s) => s.id === id);
    if (idx !== -1) {
      setIsPlaying(false);
      goToStep(idx);
    }
  };

  // Guided auto-playback through the PCR steps
  useEffect(() => {
    if (!isPlaying) return;

    if (currentStep.id === 'denature-heat' && denatureTemp < 95) {
      const t = window.setTimeout(() => {
        setDenatureTemp((prev) => Math.min(95, prev + 4));
      }, 120);
      return () => window.clearTimeout(t);
    }

    if (currentStep.id === 'anneal' && (!forwardPrimerBound || !reversePrimerBound)) {
      const t = window.setTimeout(() => {
        if (!forwardPrimerBound) {
          setForwardPrimerBound(true);
        } else {
          setReversePrimerBound(true);
        }
      }, 650);
      return () => window.clearTimeout(t);
    }

    if (currentStep.id === 'extend' && extensionProgress < TOTAL_EXTENSION_BASES) {
      const t = window.setTimeout(() => {
        setExtensionProgress((prev) => Math.min(TOTAL_EXTENSION_BASES, prev + 1));
      }, 420);
      return () => window.clearTimeout(t);
    }

    if (stepIndex < PCR_STEPS.length - 1) {
      const delay = currentStep.id === 'extend' ? 600 : 1800;
      const t = window.setTimeout(() => {
        const nextIdx = stepIndex + 1;
        const nextId = PCR_STEPS[nextIdx].id;
        setStepIndex(nextIdx);
        if (nextId === 'denature-heat') setDenatureTemp(45);
        if (nextId === 'denature-split') setDenatureTemp(95);
        if (nextId === 'anneal') {
          setForwardPrimerBound(false);
          setReversePrimerBound(false);
        }
        if (nextId === 'extend') {
          setForwardPrimerBound(true);
          setReversePrimerBound(true);
          setExtensionProgress(0);
        }
        if (nextId === 'complete') {
          setExtensionProgress(TOTAL_EXTENSION_BASES);
          onCompleteCycle();
        }
      }, delay);
      return () => window.clearTimeout(t);
    } else {
      setIsPlaying(false);
    }
  }, [
    isPlaying,
    stepIndex,
    currentStep.id,
    denatureTemp,
    forwardPrimerBound,
    reversePrimerBound,
    extensionProgress,
    onCompleteCycle,
  ]);

  // Compute vertical geometry of original template strands in the 860x360 SVG stage
  // Intact duplex sits near center (topY = 148, bottomY = 212)
  // Separated templates sit far apart (topY = 66, bottomY = 294) leaving room for new strands in the middle!
  const separationRatio = (() => {
    if (currentStep.id === 'setup') return 0;
    if (currentStep.id === 'denature-heat') {
      return Math.max(0, Math.min(1, (denatureTemp - 55) / 40));
    }
    return 1;
  })();

  const topTemplateY = 148 - separationRatio * 82; // 148 -> 66
  const bottomTemplateY = 212 + separationRatio * 82; // 212 -> 294

  // New strand Y coordinates (when annealed/extended)
  // New bottom strand pairs directly underneath top template (y = 66 + 62 = 128)
  const newTopDuplexBottomY = topTemplateY + 62;
  // New top strand pairs directly above bottom template (y = 294 - 62 = 232)
  const newBottomDuplexTopY = bottomTemplateY - 62;

  // Base horizontal layout
  const startX = 112;
  const baseSpacing = 48;
  const getBaseX = (idx: number) => startX + idx * baseSpacing;

  const showPrimersDocking =
    currentStep.id === 'anneal' ||
    currentStep.id === 'extend' ||
    currentStep.id === 'complete';

  const showExtension = currentStep.id === 'extend' || currentStep.id === 'complete';
  const activeExtensionCount =
    currentStep.id === 'complete' ? TOTAL_EXTENSION_BASES : showExtension ? extensionProgress : 0;

  // Indices of newly synthesised bases
  // Forward primer is 0..3 -> Taq extends left-to-right on bottom template: indices 4 .. 4 + activeExtensionCount - 1
  const bottomExtendedEndIdx = PRIMER_LENGTH + activeExtensionCount - 1;
  // Reverse primer is 10..13 -> Taq extends right-to-left on top template: indices (9 - activeExtensionCount + 1) .. 9
  const topExtendedStartIdx = TARGET_SEQUENCE.length - PRIMER_LENGTH - activeExtensionCount;

  const handleStartNextCycle = () => {
    onCompleteCycle();
    setIsPlaying(false);
    goToStep(1);
    setDenatureTemp(45);
  };

  return (
    <section id="pcr-simulator" className="scroll-mt-20">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1.5">
            OCR A Biology (H420) · Module 6.1.3 Manipulating Genomes · Interactive Stage
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Polymerase Chain Reaction (PCR) Strand Simulator
          </h1>
        </div>

        <div className="flex items-center gap-4 text-sm text-slate-600 tabular-nums">
          <span>
            Cycle{' '}
            <strong className="font-mono font-semibold text-slate-900">
              {completedCycles + 1}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            DNA copies:{' '}
            <strong className="font-mono font-semibold text-slate-900">
              {Math.pow(2, completedCycles).toLocaleString()}
            </strong>
          </span>
        </div>
      </div>

      {/* Step Selector Segmented Navigation Strip */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 p-1.5 bg-slate-100 rounded-xl mb-6"
        role="tablist"
        aria-label="PCR interactive steps"
      >
        {PCR_STEPS.map((step, idx) => {
          const isActive = idx === stepIndex;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setIsPlaying(false);
                goToStep(idx);
              }}
              className={`px-3 py-2 text-xs font-medium rounded-lg text-left transition-all whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span
                className="inline-block w-1.5 h-1.5 rounded-full mr-2 align-middle"
                style={{ backgroundColor: step.accentHex }}
                aria-hidden="true"
              />
              {step.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Two-Zone Sandbox Layout (8 cols interactive stage + 4 cols control & concept deck) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: Interactive Molecular DNA Canvas + Thermal Curve */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Stage Status Header Bar */}
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
              <div className="flex items-center gap-2.5 text-sm">
                <span
                  className="font-semibold"
                  style={{ color: currentStep.accentHex }}
                >
                  {currentStep.stageGroup}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-medium text-slate-800">{currentStep.title}</span>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums text-slate-900">
                <Thermometer
                  className="w-4 h-4 shrink-0"
                  style={{ color: currentStep.accentHex }}
                  aria-hidden="true"
                />
                <span>
                  {currentStep.id === 'denature-heat'
                    ? `${denatureTemp} °C`
                    : `${currentStep.temperatureC} °C`}
                </span>
              </div>
            </div>

            {/* SVG Molecular Stage */}
            <div className="relative px-3 py-4 sm:px-5 sm:py-5 bg-white">
              <svg
                viewBox="0 0 860 360"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={`Interactive DNA strand diagram during ${currentStep.title}`}
              >
                {/* Subtle laboratory background grid */}
                <defs>
                  <pattern
                    id="lab-grid"
                    width="32"
                    height="32"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect x={0} y={0} width={860} height={360} fill="url(#lab-grid)" rx={8} />

                {/* Thermal glow tint during 95 °C denaturation */}
                {(currentStep.id === 'denature-heat' || currentStep.id === 'denature-split') && (
                  <rect
                    x={0}
                    y={0}
                    width={860}
                    height={360}
                    fill="#DC2626"
                    fillOpacity={currentStep.id === 'denature-heat' ? ((denatureTemp - 25) / 70) * 0.045 : 0.045}
                    rx={8}
                  />
                )}

                {/* Duplex completion brackets when Cycle Complete */}
                {currentStep.id === 'complete' && (
                  <g>
                    <rect
                      x={40}
                      y={32}
                      width={780}
                      height={128}
                      rx={10}
                      fill="#059669"
                      fillOpacity={0.045}
                      stroke="#059669"
                      strokeOpacity={0.35}
                      strokeDasharray="5 4"
                    />
                    <text
                      x={54}
                      y={48}
                      className="fill-[#047857] text-[11px] font-semibold"
                    >
                      DNA Copy 1 (1 Original Template + 1 Newly Synthesised Strand)
                    </text>

                    <rect
                      x={40}
                      y={200}
                      width={780}
                      height={128}
                      rx={10}
                      fill="#059669"
                      fillOpacity={0.045}
                      stroke="#059669"
                      strokeOpacity={0.35}
                      strokeDasharray="5 4"
                    />
                    <text
                      x={54}
                      y={216}
                      className="fill-[#047857] text-[11px] font-semibold"
                    >
                      DNA Copy 2 (1 Newly Synthesised Strand + 1 Original Template)
                    </text>
                  </g>
                )}

                {/* Free floating DNA nucleotides (dNTPs) in buffer during Setup / Split / Anneal / Extend */}
                {currentStep.id !== 'complete' && (
                  <g opacity={currentStep.id === 'extend' ? 0.55 : 0.42}>
                    {[
                      { x: 168, y: 182, base: 'A' as Base },
                      { x: 295, y: 176, base: 'G' as Base },
                      { x: 430, y: 185, base: 'T' as Base },
                      { x: 560, y: 175, base: 'C' as Base },
                      { x: 690, y: 184, base: 'A' as Base },
                    ].map((nuc, i) => {
                      if (separationRatio < 0.45 && (i === 1 || i === 2 || i === 3)) {
                        return null;
                      }
                      const c = BASE_COLORS[nuc.base];
                      return (
                        <g key={i} transform={`translate(${nuc.x}, ${nuc.y})`}>
                          <rect
                            x={-11}
                            y={-10}
                            width={22}
                            height={20}
                            rx={4}
                            fill={c.fill}
                            stroke={c.stroke}
                            strokeWidth={1.1}
                          />
                          <text
                            x={0}
                            y={4}
                            textAnchor="middle"
                            fill={c.text}
                            className="text-[10px] font-mono font-semibold"
                          >
                            {nuc.base}
                          </text>
                        </g>
                      );
                    })}
                    {separationRatio >= 0.65 && (
                      <text
                        x={430}
                        y={162}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px] font-medium"
                      >
                        Free DNA nucleotides (dNTPs) in buffer
                      </text>
                    )}
                  </g>
                )}

                {/* Original Hydrogen Bonds between original Top and Bottom strands */}
                {TARGET_SEQUENCE.map((bp) => {
                  // A=T (2 H-bonds) breaks around 72°C; C=G (3 H-bonds) breaks around 84°C
                  const breakThreshold = bp.hBonds === 2 ? 72 : 84;
                  const isBroken =
                    currentStep.id !== 'setup' &&
                    (currentStep.id !== 'denature-heat' || denatureTemp >= breakThreshold);

                  if (isBroken) return null;

                  const cx = getBaseX(bp.index);
                  const offsets = bp.hBonds === 2 ? [-4, 4] : [-6, 0, 6];
                  const isStressed =
                    currentStep.id === 'denature-heat' && denatureTemp >= 60;

                  return (
                    <g key={`orig-hb-${bp.index}`}>
                      {offsets.map((dx, j) => (
                        <line
                          key={j}
                          x1={cx + dx}
                          y1={topTemplateY + 18}
                          x2={cx + dx}
                          y2={bottomTemplateY - 18}
                          stroke={isStressed ? '#DC2626' : '#64748B'}
                          strokeWidth={1.6}
                          strokeDasharray="3 3"
                        />
                      ))}
                    </g>
                  );
                })}

                {/* ================= ORIGINAL TOP TEMPLATE STRAND (5' -> 3') ================= */}
                <g
                  style={{
                    transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {/* Sugar-phosphate backbone line */}
                  <line
                    x1={78}
                    y1={topTemplateY}
                    x2={774}
                    y2={topTemplateY}
                    stroke="#1E293B"
                    strokeWidth={4.5}
                    strokeLinecap="round"
                  />
                  {/* Polarity labels */}
                  <text
                    x={60}
                    y={topTemplateY + 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[13px] font-mono font-semibold"
                  >
                    5′
                  </text>
                  <text
                    x={794}
                    y={topTemplateY + 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[13px] font-mono font-semibold"
                  >
                    3′
                  </text>
                  <text
                    x={430}
                    y={topTemplateY - 14}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10.5px] font-medium"
                  >
                    Original Template Strand A (5′ → 3′)
                  </text>

                  {/* Bases on Top Template */}
                  {TARGET_SEQUENCE.map((bp) => {
                    const cx = getBaseX(bp.index);
                    const c = BASE_COLORS[bp.top];
                    const isSelected =
                      selectedBaseInfo?.strand === 'Top (5′ → 3′)' &&
                      selectedBaseInfo?.index === bp.index;
                    return (
                      <g
                        key={`top-${bp.index}`}
                        className="cursor-pointer"
                        onClick={() =>
                          setSelectedBaseInfo({
                            strand: 'Top (5′ → 3′)',
                            index: bp.index,
                            base: bp.top,
                            hBonds: bp.hBonds,
                          })
                        }
                      >
                        {/* Backbone phosphate dot */}
                        <circle cx={cx} cy={topTemplateY} r={3} fill="#0F172A" />
                        {/* Base peg */}
                        <rect
                          x={cx - 14}
                          y={topTemplateY + 4}
                          width={28}
                          height={22}
                          rx={4}
                          fill={c.fill}
                          stroke={isSelected ? '#0F172A' : c.stroke}
                          strokeWidth={isSelected ? 2.2 : 1.4}
                        />
                        <text
                          x={cx}
                          y={topTemplateY + 19}
                          textAnchor="middle"
                          fill={c.text}
                          className="text-[12px] font-mono font-semibold"
                        >
                          {bp.top}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* ================= ORIGINAL BOTTOM TEMPLATE STRAND (3' -> 5') ================= */}
                <g
                  style={{
                    transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <line
                    x1={78}
                    y1={bottomTemplateY}
                    x2={774}
                    y2={bottomTemplateY}
                    stroke="#1E293B"
                    strokeWidth={4.5}
                    strokeLinecap="round"
                  />
                  <text
                    x={60}
                    y={bottomTemplateY + 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[13px] font-mono font-semibold"
                  >
                    3′
                  </text>
                  <text
                    x={794}
                    y={bottomTemplateY + 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[13px] font-mono font-semibold"
                  >
                    5′
                  </text>
                  <text
                    x={430}
                    y={bottomTemplateY + 22}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10.5px] font-medium"
                  >
                    Original Template Strand B (3′ → 5′)
                  </text>

                  {TARGET_SEQUENCE.map((bp) => {
                    const cx = getBaseX(bp.index);
                    const c = BASE_COLORS[bp.bottom];
                    const isSelected =
                      selectedBaseInfo?.strand === 'Bottom (3′ → 5′)' &&
                      selectedBaseInfo?.index === bp.index;
                    return (
                      <g
                        key={`bot-${bp.index}`}
                        className="cursor-pointer"
                        onClick={() =>
                          setSelectedBaseInfo({
                            strand: 'Bottom (3′ → 5′)',
                            index: bp.index,
                            base: bp.bottom,
                            hBonds: bp.hBonds,
                          })
                        }
                      >
                        <circle cx={cx} cy={bottomTemplateY} r={3} fill="#0F172A" />
                        <rect
                          x={cx - 14}
                          y={bottomTemplateY - 26}
                          width={28}
                          height={22}
                          rx={4}
                          fill={c.fill}
                          stroke={isSelected ? '#0F172A' : c.stroke}
                          strokeWidth={isSelected ? 2.2 : 1.4}
                        />
                        <text
                          x={cx}
                          y={bottomTemplateY - 11}
                          textAnchor="middle"
                          fill={c.text}
                          className="text-[12px] font-mono font-semibold"
                        >
                          {bp.bottom}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* ================= REVERSE PRIMER & NEW STRAND ON TOP TEMPLATE (3' <- 5') ================= */}
                {showPrimersDocking && (
                  <g>
                    {/* Reverse primer sits at indices 10..13 (3' end of Top Template) */}
                    {(() => {
                      const yPos = reversePrimerBound ? newTopDuplexBottomY : newTopDuplexBottomY + 34;
                      const primerStartX = getBaseX(10) - 18;
                      const primerEndX = getBaseX(13) + 18;

                      return (
                        <g
                          className={currentStep.id === 'anneal' ? 'cursor-pointer' : undefined}
                          onClick={() => {
                            if (currentStep.id === 'anneal') {
                              setReversePrimerBound((v) => !v);
                            }
                          }}
                        >
                          {/* Hydrogen bonds for bound reverse primer */}
                          {reversePrimerBound &&
                            TARGET_SEQUENCE.slice(10, 14).map((bp) => {
                              const cx = getBaseX(bp.index);
                              const offsets = bp.hBonds === 2 ? [-4, 4] : [-6, 0, 6];
                              return offsets.map((dx, j) => (
                                <line
                                  key={`rp-hb-${bp.index}-${j}`}
                                  x1={cx + dx}
                                  y1={topTemplateY + 26}
                                  x2={cx + dx}
                                  y2={yPos - 26}
                                  stroke="#0284C7"
                                  strokeWidth={1.5}
                                  strokeDasharray="2.5 2.5"
                                />
                              ));
                            })}

                          {/* Primer backbone */}
                          <line
                            x1={primerStartX}
                            y1={yPos}
                            x2={primerEndX}
                            y2={yPos}
                            stroke="#0284C7"
                            strokeWidth={4.5}
                            strokeLinecap="round"
                          />
                          {/* Polarity on primer */}
                          <text
                            x={primerEndX + 14}
                            y={yPos + 4}
                            textAnchor="middle"
                            className="fill-[#0369A1] text-[12px] font-mono font-semibold"
                          >
                            5′
                          </text>
                          {!showExtension && (
                            <text
                              x={primerStartX - 14}
                              y={yPos + 4}
                              textAnchor="middle"
                              className="fill-[#0369A1] text-[12px] font-mono font-semibold"
                            >
                              3′
                            </text>
                          )}
                          <text
                            x={(primerStartX + primerEndX) / 2}
                            y={yPos + 17}
                            textAnchor="middle"
                            className="fill-[#0369A1] text-[10px] font-semibold"
                          >
                            {reversePrimerBound
                              ? 'Reverse Primer (annealed)'
                              : 'Click to anneal Reverse Primer'}
                          </text>

                          {/* Primer bases */}
                          {TARGET_SEQUENCE.slice(10, 14).map((bp) => {
                            const cx = getBaseX(bp.index);
                            const c = BASE_COLORS[bp.bottom];
                            return (
                              <g key={`rp-b-${bp.index}`}>
                                <rect
                                  x={cx - 14}
                                  y={yPos - 26}
                                  width={28}
                                  height={22}
                                  rx={4}
                                  fill={c.fill}
                                  stroke="#0284C7"
                                  strokeWidth={1.6}
                                />
                                <text
                                  x={cx}
                                  y={yPos - 11}
                                  textAnchor="middle"
                                  fill={c.text}
                                  className="text-[12px] font-mono font-semibold"
                                >
                                  {bp.bottom}
                                </text>
                              </g>
                            );
                          })}
                        </g>
                      );
                    })()}

                    {/* Newly synthesised strand extending RIGHT -> LEFT (5' -> 3') from Reverse Primer */}
                    {showExtension && activeExtensionCount > 0 && (
                      <g>
                        {/* Emerald sugar-phosphate backbone (phosphodiester bonds) */}
                        <line
                          x1={getBaseX(topExtendedStartIdx) - 18}
                          y1={newTopDuplexBottomY}
                          x2={getBaseX(10) - 18}
                          y2={newTopDuplexBottomY}
                          stroke="#059669"
                          strokeWidth={4.5}
                          strokeLinecap="round"
                        />
                        <text
                          x={getBaseX(topExtendedStartIdx) - 32}
                          y={newTopDuplexBottomY + 4}
                          textAnchor="middle"
                          className="fill-[#047857] text-[12px] font-mono font-semibold"
                        >
                          3′
                        </text>

                        {TARGET_SEQUENCE.slice(topExtendedStartIdx, 10).map((bp) => {
                          const cx = getBaseX(bp.index);
                          const c = BASE_COLORS[bp.bottom];
                          const offsets = bp.hBonds === 2 ? [-4, 4] : [-6, 0, 6];
                          return (
                            <g key={`new-top-${bp.index}`}>
                              {offsets.map((dx, j) => (
                                <line
                                  key={j}
                                  x1={cx + dx}
                                  y1={topTemplateY + 26}
                                  x2={cx + dx}
                                  y2={newTopDuplexBottomY - 26}
                                  stroke="#059669"
                                  strokeWidth={1.5}
                                  strokeDasharray="2.5 2.5"
                                />
                              ))}
                              <rect
                                x={cx - 14}
                                y={newTopDuplexBottomY - 26}
                                width={28}
                                height={22}
                                rx={4}
                                fill={c.fill}
                                stroke="#059669"
                                strokeWidth={1.6}
                              />
                              <text
                                x={cx}
                                y={newTopDuplexBottomY - 11}
                                textAnchor="middle"
                                fill={c.text}
                                className="text-[12px] font-mono font-semibold"
                              >
                                {bp.bottom}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    )}

                    {/* Taq DNA Polymerase Enzyme moving Right -> Left along Top Template */}
                    {currentStep.id === 'extend' && (
                      <g
                        transform={`translate(${
                          activeExtensionCount === 0
                            ? getBaseX(10) - 24
                            : getBaseX(Math.max(0, topExtendedStartIdx)) - 8
                        }, ${newTopDuplexBottomY - 6})`}
                      >
                        <rect
                          x={-36}
                          y={-15}
                          width={72}
                          height={30}
                          rx={15}
                          fill="#059669"
                          fillOpacity={0.94}
                          stroke="#064E3B"
                          strokeWidth={1.5}
                        />
                        <text
                          x={0}
                          y={4}
                          textAnchor="middle"
                          className="fill-white text-[10.5px] font-semibold"
                        >
                          ← Taq pol
                        </text>
                      </g>
                    )}
                  </g>
                )}

                {/* ================= FORWARD PRIMER & NEW STRAND ON BOTTOM TEMPLATE (5' -> 3') ================= */}
                {showPrimersDocking && (
                  <g>
                    {(() => {
                      const yPos = forwardPrimerBound ? newBottomDuplexTopY : newBottomDuplexTopY - 34;
                      const primerStartX = getBaseX(0) - 18;
                      const primerEndX = getBaseX(3) + 18;

                      return (
                        <g
                          className={currentStep.id === 'anneal' ? 'cursor-pointer' : undefined}
                          onClick={() => {
                            if (currentStep.id === 'anneal') {
                              setForwardPrimerBound((v) => !v);
                            }
                          }}
                        >
                          {forwardPrimerBound &&
                            TARGET_SEQUENCE.slice(0, 4).map((bp) => {
                              const cx = getBaseX(bp.index);
                              const offsets = bp.hBonds === 2 ? [-4, 4] : [-6, 0, 6];
                              return offsets.map((dx, j) => (
                                <line
                                  key={`fp-hb-${bp.index}-${j}`}
                                  x1={cx + dx}
                                  y1={yPos + 26}
                                  x2={cx + dx}
                                  y2={bottomTemplateY - 26}
                                  stroke="#0284C7"
                                  strokeWidth={1.5}
                                  strokeDasharray="2.5 2.5"
                                />
                              ));
                            })}

                          <line
                            x1={primerStartX}
                            y1={yPos}
                            x2={primerEndX}
                            y2={yPos}
                            stroke="#0284C7"
                            strokeWidth={4.5}
                            strokeLinecap="round"
                          />
                          <text
                            x={primerStartX - 14}
                            y={yPos + 4}
                            textAnchor="middle"
                            className="fill-[#0369A1] text-[12px] font-mono font-semibold"
                          >
                            5′
                          </text>
                          {!showExtension && (
                            <text
                              x={primerEndX + 14}
                              y={yPos + 4}
                              textAnchor="middle"
                              className="fill-[#0369A1] text-[12px] font-mono font-semibold"
                            >
                              3′
                            </text>
                          )}
                          <text
                            x={(primerStartX + primerEndX) / 2}
                            y={yPos - 11}
                            textAnchor="middle"
                            className="fill-[#0369A1] text-[10px] font-semibold"
                          >
                            {forwardPrimerBound
                              ? 'Forward Primer (annealed)'
                              : 'Click to anneal Forward Primer'}
                          </text>

                          {TARGET_SEQUENCE.slice(0, 4).map((bp) => {
                            const cx = getBaseX(bp.index);
                            const c = BASE_COLORS[bp.top];
                            return (
                              <g key={`fp-b-${bp.index}`}>
                                <rect
                                  x={cx - 14}
                                  y={yPos + 4}
                                  width={28}
                                  height={22}
                                  rx={4}
                                  fill={c.fill}
                                  stroke="#0284C7"
                                  strokeWidth={1.6}
                                />
                                <text
                                  x={cx}
                                  y={yPos + 19}
                                  textAnchor="middle"
                                  fill={c.text}
                                  className="text-[12px] font-mono font-semibold"
                                >
                                  {bp.top}
                                </text>
                              </g>
                            );
                          })}
                        </g>
                      );
                    })()}

                    {/* Newly synthesised strand extending LEFT -> RIGHT (5' -> 3') from Forward Primer */}
                    {showExtension && activeExtensionCount > 0 && (
                      <g>
                        <line
                          x1={getBaseX(3) + 18}
                          y1={newBottomDuplexTopY}
                          x2={getBaseX(bottomExtendedEndIdx) + 18}
                          y2={newBottomDuplexTopY}
                          stroke="#059669"
                          strokeWidth={4.5}
                          strokeLinecap="round"
                        />
                        <text
                          x={getBaseX(bottomExtendedEndIdx) + 32}
                          y={newBottomDuplexTopY + 4}
                          textAnchor="middle"
                          className="fill-[#047857] text-[12px] font-mono font-semibold"
                        >
                          3′
                        </text>

                        {TARGET_SEQUENCE.slice(PRIMER_LENGTH, bottomExtendedEndIdx + 1).map(
                          (bp) => {
                            const cx = getBaseX(bp.index);
                            const c = BASE_COLORS[bp.top];
                            const offsets = bp.hBonds === 2 ? [-4, 4] : [-6, 0, 6];
                            return (
                              <g key={`new-bot-${bp.index}`}>
                                {offsets.map((dx, j) => (
                                  <line
                                    key={j}
                                    x1={cx + dx}
                                    y1={newBottomDuplexTopY + 26}
                                    x2={cx + dx}
                                    y2={bottomTemplateY - 26}
                                    stroke="#059669"
                                    strokeWidth={1.5}
                                    strokeDasharray="2.5 2.5"
                                  />
                                ))}
                                <rect
                                  x={cx - 14}
                                  y={newBottomDuplexTopY + 4}
                                  width={28}
                                  height={22}
                                  rx={4}
                                  fill={c.fill}
                                  stroke="#059669"
                                  strokeWidth={1.6}
                                />
                                <text
                                  x={cx}
                                  y={newBottomDuplexTopY + 19}
                                  textAnchor="middle"
                                  fill={c.text}
                                  className="text-[12px] font-mono font-semibold"
                                >
                                  {bp.top}
                                </text>
                              </g>
                            );
                          }
                        )}
                      </g>
                    )}

                    {/* Taq DNA Polymerase Enzyme moving Left -> Right along Bottom Template */}
                    {currentStep.id === 'extend' && (
                      <g
                        transform={`translate(${
                          activeExtensionCount === 0
                            ? getBaseX(3) + 24
                            : getBaseX(Math.min(13, bottomExtendedEndIdx)) + 8
                        }, ${newBottomDuplexTopY + 6})`}
                      >
                        <rect
                          x={-36}
                          y={-15}
                          width={72}
                          height={30}
                          rx={15}
                          fill="#059669"
                          fillOpacity={0.94}
                          stroke="#064E3B"
                          strokeWidth={1.5}
                        />
                        <text
                          x={0}
                          y={4}
                          textAnchor="middle"
                          className="fill-white text-[10.5px] font-semibold"
                        >
                          Taq pol →
                        </text>
                      </g>
                    )}
                  </g>
                )}
              </svg>

              {/* Base Inspector Readout if student clicks a base */}
              {selectedBaseInfo && (
                <div className="mt-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                  <div>
                    <span className="font-semibold text-slate-900">
                      Position {selectedBaseInfo.index + 1} · {selectedBaseInfo.strand}:
                    </span>{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {selectedBaseInfo.base}
                    </span>{' '}
                    ({BASE_COLORS[selectedBaseInfo.base].name}) pairs with{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {BASE_COLORS[selectedBaseInfo.base].complement}
                    </span>{' '}
                    ({BASE_COLORS[BASE_COLORS[selectedBaseInfo.base].complement].name}) via{' '}
                    <strong className="text-slate-900">
                      {selectedBaseInfo.hBonds} hydrogen bonds
                    </strong>
                    .
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBaseInfo(null)}
                    className="text-slate-500 hover:text-slate-900 font-medium underline underline-offset-2"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>

            {/* Stage-Specific Interactive Controls Bar */}
            <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/70 space-y-4">
              {/* Contextual hands-on manipulation for the active stage */}
              {currentStep.id === 'denature-heat' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <label htmlFor="denature-temp-slider" className="font-medium text-slate-700">
                        Thermal Cycler Heat (Denaturation)
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-[#DC2626]">
                        {denatureTemp} °C
                      </span>
                    </div>
                    <input
                      id="denature-temp-slider"
                      type="range"
                      min={25}
                      max={95}
                      step={1}
                      value={denatureTemp}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setDenatureTemp(Number(e.target.value));
                      }}
                      className="w-full accent-[#DC2626] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
                      <span>25 °C (Intact)</span>
                      <span>72 °C (A=T break)</span>
                      <span>84 °C (C≡G break)</span>
                      <span>95 °C (Separated)</span>
                    </div>
                  </div>
                </div>
              )}

              {currentStep.id === 'anneal' && (
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <span className="text-xs font-medium text-slate-700">
                    Interactive Primer Binding (55 °C):
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setForwardPrimerBound((v) => !v)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        forwardPrimerBound
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-[#0284C7]'
                      }`}
                    >
                      {forwardPrimerBound ? '✓ Forward Primer Bound' : 'Bind Forward Primer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReversePrimerBound((v) => !v)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        reversePrimerBound
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-[#0284C7]'
                      }`}
                    >
                      {reversePrimerBound ? '✓ Reverse Primer Bound' : 'Bind Reverse Primer'}
                    </button>
                  </div>
                </div>
              )}

              {currentStep.id === 'extend' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <label htmlFor="extension-slider" className="font-medium text-slate-700">
                        Taq Polymerase Extension (5′ → 3′ nucleotides added per strand)
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-[#059669]">
                        {extensionProgress} / {TOTAL_EXTENSION_BASES} bp
                      </span>
                    </div>
                    <input
                      id="extension-slider"
                      type="range"
                      min={0}
                      max={TOTAL_EXTENSION_BASES}
                      step={1}
                      value={extensionProgress}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setExtensionProgress(Number(e.target.value));
                      }}
                      className="w-full accent-[#059669] cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {/* Primary Playback & Step Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      goToStep(stepIndex - 1);
                    }}
                    disabled={stepIndex === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlaying && stepIndex === PCR_STEPS.length - 1) {
                        goToStep(0);
                      }
                      setIsPlaying((p) => !p);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        Pause Cycle
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        {stepIndex === PCR_STEPS.length - 1 ? 'Replay Cycle' : 'Play Cycle'}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      if (stepIndex === PCR_STEPS.length - 2) {
                        onCompleteCycle();
                      }
                      goToStep(stepIndex + 1);
                    }}
                    disabled={stepIndex === PCR_STEPS.length - 1}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    Next Step
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {currentStep.id === 'complete' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleStartNextCycle}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Run Next Cycle
                      </button>
                      <button
                        type="button"
                        onClick={onGoToElectrophoresis}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0284C7] text-white hover:bg-[#0369A1] transition-colors whitespace-nowrap"
                      >
                        Separate in Gel
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        goToStep(0);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset Step
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Molecular Legend & Thermal Cycler Profile Graph */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-3">Strand &amp; Bond Key</h3>
                <dl className="space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-1 rounded-full bg-[#1E293B] shrink-0" aria-hidden="true" />
                    <span>Original DNA template backbone</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-1 rounded-full bg-[#0284C7] shrink-0" aria-hidden="true" />
                    <span>Short single-stranded DNA primers</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-1 rounded-full bg-[#059669] shrink-0" aria-hidden="true" />
                    <span>Newly synthesised strand (Taq pol)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-6 border-t-2 border-dashed border-slate-500 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Hydrogen bonds (A=T: 2, C≡G: 3)</span>
                  </div>
                </dl>
              </div>
              <p className="text-[11px] text-slate-500 mt-4 pt-3 border-t border-slate-100">
                Tip: Click any base on the template strands to check its complementary pairing.
              </p>
            </div>

            <div className="md:col-span-7">
              <ThermalProfileChart
                currentStepId={currentStep.id}
                denatureTemp={denatureTemp}
                extensionProgress={extensionProgress}
                onSelectStep={selectStepById}
              />
            </div>
          </div>
        </div>

        {/* RIGHT ZONE: Concept & Strand Breakdown Deck */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">
              Step {currentStep.stepNumber} of {PCR_STEPS.length} · {currentStep.tempRangeLabel}
            </div>
            <h2 className="text-lg font-semibold text-slate-900 leading-snug">
              {currentStep.title}
            </h2>
          </div>

          {/* Focused DNA Strand State */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
            <div className="text-xs font-semibold text-slate-900">
              What is happening to the DNA strands
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {currentStep.strandSummary}
            </p>
          </div>

          {/* Brief Stage Explanation */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900">Stage Explanation</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {currentStep.briefExplanation}
            </p>
          </div>

          {/* Molecular Bond Status */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900">Bond State</h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="font-semibold text-slate-800">Hydrogen bonds: </span>
                <span className="text-slate-600">{currentStep.bondStatus.hydrogenBonds}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-800">Phosphodiester bonds: </span>
                <span className="text-slate-600">{currentStep.bondStatus.phosphodiesterBonds}</span>
              </div>
            </div>
          </div>

          {/* OCR A Key Exam Points */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900">OCR A Key Points</h3>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              {currentStep.keyOcrPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check
                    className="w-3.5 h-3.5 mt-0.5 text-[#059669] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Reference Summary of the Three Core PCR Stages */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
              Jump to Core PCR Stages
            </h3>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => selectStepById('denature-heat')}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#DC2626]/50 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>1. Denaturation</span>
                  <span className="font-mono text-[#DC2626]">95 °C</span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  Hydrogen bonds break; dsDNA separates into two single template strands.
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectStepById('anneal')}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#0284C7]/50 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>2. Annealing</span>
                  <span className="font-mono text-[#0284C7]">55 °C</span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  Primers form H-bonds with complementary 3′ ends of each template strand.
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectStepById('extend')}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#059669]/50 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>3. Extension</span>
                  <span className="font-mono text-[#059669]">72 °C</span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  Taq polymerase synthesises new 5′ → 3′ strands via phosphodiester bonds.
                </p>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
