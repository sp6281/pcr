import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sun,
  Eye,
  Grid3x3,
  CheckCircle2,
  XCircle,
  Zap,
} from 'lucide-react';
import { GEL_LANES, GelSampleLane, getTargetMigrationFraction } from '../data/pcrData';

interface SelectedBand {
  laneId: string;
  laneLabel: string;
  bp: number;
  migrationMm: number;
  yPercent: number;
}

export const GelElectrophoresisLab: React.FC = () => {
  const [loadedLaneIds, setLoadedLaneIds] = useState<string[]>(['ladder', 'pcr-sample']);
  const [voltage, setVoltage] = useState<number>(100);
  const [runProgress, setRunProgress] = useState<number>(0); // 0 to 100
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [uvLightOn, setUvLightOn] = useState<boolean>(false);
  const [showMesh, setShowMesh] = useState<boolean>(false);
  const [selectedBand, setSelectedBand] = useState<SelectedBand | null>(null);
  const [matchGuess, setMatchGuess] = useState<string | null>(null);

  const allLoaded = loadedLaneIds.length === GEL_LANES.length;
  const runFinished = runProgress >= 100;

  // Animate fragment migration through agarose gel proportional to voltage
  useEffect(() => {
    if (!isRunning) return;
    if (runProgress >= 100) {
      setIsRunning(false);
      return;
    }

    const speedFactor = voltage / 100; // 0.6x to 1.5x
    const interval = window.setInterval(() => {
      setRunProgress((prev) => {
        const next = prev + 1.4 * speedFactor;
        if (next >= 100) {
          setIsRunning(false);
          return 100;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [isRunning, voltage, runProgress]);

  const toggleLoadLane = (laneId: string) => {
    if (runProgress > 0) return; // Cannot pipette into wells mid-run
    setLoadedLaneIds((prev) =>
      prev.includes(laneId) ? prev.filter((id) => id !== laneId) : [...prev, laneId]
    );
  };

  const handleLoadAll = () => {
    if (runProgress > 0) return;
    setLoadedLaneIds(GEL_LANES.map((l) => l.id));
  };

  const handleStartPause = () => {
    if (loadedLaneIds.length === 0) return;
    if (runProgress >= 100) {
      setRunProgress(0);
      setSelectedBand(null);
      setIsRunning(true);
    } else {
      setIsRunning((r) => !r);
    }
  };

  const handleResetGel = () => {
    setIsRunning(false);
    setRunProgress(0);
    setUvLightOn(false);
    setSelectedBand(null);
    setMatchGuess(null);
  };

  // Current Electrophoresis Stage (1..4) for step-by-step guidance
  const currentGelStep = (() => {
    if (runProgress === 0 && !allLoaded) return 1;
    if (runProgress < 100) return 2;
    if (!uvLightOn) return 3;
    return 4;
  })();

  // SVG Gel Geometry (viewBox 0 0 760 440)
  const gelLeft = 104;
  const gelTop = 64;
  const gelWidth = 560;
  const gelHeight = 320;
  const wellY = gelTop + 26;
  const migrationStartY = wellY + 14;
  const maxMigrationHeight = gelHeight - 54; // ~266px -> represents 80 mm gel travel

  const getLaneCenterX = (index: number) => {
    const laneSpan = gelWidth / GEL_LANES.length;
    return gelLeft + laneSpan * index + laneSpan / 2;
  };

  const handleSelectBand = (lane: GelSampleLane, bp: number) => {
    if (!uvLightOn || runProgress < 15) return;
    const targetFrac = getTargetMigrationFraction(bp);
    const currentFrac = targetFrac * (runProgress / 100);
    const migrationMm = Math.round(currentFrac * 80 * 10) / 10;
    const yPercent = Math.round(currentFrac * 100);
    setSelectedBand({
      laneId: lane.id,
      laneLabel: lane.label,
      bp,
      migrationMm,
      yPercent,
    });
  };

  return (
    <section id="electrophoresis" className="scroll-mt-20 pt-10 border-t border-slate-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1.5">
            DNA Fragment Separation · Agarose Gel Matrix &amp; Profiling
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Separation by Gel Electrophoresis
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
          <span>
            Loaded wells:{' '}
            <strong className="font-mono text-slate-900">
              {loadedLaneIds.length}/{GEL_LANES.length}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Potential:{' '}
            <strong className="font-mono text-slate-900">{voltage} V</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Run progress:{' '}
            <strong className="font-mono text-slate-900">{Math.round(runProgress)}%</strong>
          </span>
        </div>
      </div>

      {/* 4-Step Electrophoresis Progress Indicator Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-6">
        {[
          { num: 1, label: '01. Pipette DNA into Wells (−)' },
          { num: 2, label: '02. Apply Current (Migration)' },
          { num: 3, label: '03. Visualise under UV Light' },
          { num: 4, label: '04. Measure & Match Bands' },
        ].map((step) => {
          const isCurrent = currentGelStep === step.num;
          const isDone = currentGelStep > step.num;
          return (
            <div
              key={step.num}
              className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                isCurrent
                  ? 'bg-slate-900 text-white border-slate-900'
                  : isDone
                  ? 'bg-emerald-50/70 text-[#047857] border-emerald-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {step.label}
            </div>
          );
        })}
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: Interactive Agarose Gel Electrophoresis Tank */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Tank Control Bar */}
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <span>Agarose Gel Tank (1.5% agarose in conductive buffer)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMesh((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  showMesh
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" aria-hidden="true" />
                {showMesh ? 'Hide Gel Mesh' : 'Show Gel Mesh'}
              </button>

              <button
                type="button"
                onClick={() => setUvLightOn((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  uvLightOn
                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                    : 'bg-white text-slate-800 border-slate-300 hover:border-[#0284C7]'
                }`}
              >
                {uvLightOn ? (
                  <>
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    Switch to White Light
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    UV Transilluminator
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Interactive SVG Electrophoresis Chamber */}
          <div className="p-4 sm:p-5 bg-white">
            <svg
              viewBox="0 0 760 440"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Interactive agarose gel electrophoresis tank showing cathode wells at the top, DNA fragments separating by size, and the positive anode at the bottom"
            >
              <defs>
                {/* Porous agarose polymer mesh pattern */}
                <pattern
                  id="agarose-mesh"
                  width="18"
                  height="18"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 0 9 Q 9 2 18 9 M 9 0 Q 2 9 9 18 M 0 0 L 18 18"
                    fill="none"
                    stroke={uvLightOn ? '#38BDF8' : '#64748B'}
                    strokeOpacity={uvLightOn ? 0.22 : 0.2}
                    strokeWidth="0.9"
                  />
                </pattern>
              </defs>

              {/* Outer Buffer Tank Frame */}
              <rect
                x={20}
                y={12}
                width={720}
                height={416}
                rx={14}
                fill={uvLightOn ? '#0F172A' : '#F1F5F9'}
                stroke={uvLightOn ? '#1E293B' : '#CBD5E1'}
                strokeWidth={1.5}
              />

              {/* CATHODE (-) TOP ELECTRODE BAR */}
              <rect
                x={gelLeft}
                y={26}
                width={gelWidth}
                height={18}
                rx={5}
                fill="#1E293B"
              />
              <text
                x={gelLeft + gelWidth / 2}
                y={38.5}
                textAnchor="middle"
                className="fill-white text-[10.5px] font-semibold"
              >
                − NEGATIVE ELECTRODE (CATHODE) · DNA loaded here
              </text>

              {/* ANODE (+) BOTTOM ELECTRODE BAR */}
              <rect
                x={gelLeft}
                y={396}
                width={gelWidth}
                height={18}
                rx={5}
                fill="#DC2626"
              />
              <text
                x={gelLeft + gelWidth / 2}
                y={408.5}
                textAnchor="middle"
                className="fill-white text-[10.5px] font-semibold"
              >
                + POSITIVE ELECTRODE (ANODE) · Negatively charged DNA attracted here
              </text>

              {/* Direction of Migration Vertical Axis Arrow (Right side) */}
              <g>
                <line
                  x1={700}
                  y1={84}
                  x2={700}
                  y2={366}
                  stroke={uvLightOn ? '#94A3B8' : '#64748B'}
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                />
                <polygon
                  points="700,374 695,363 705,363"
                  fill={uvLightOn ? '#94A3B8' : '#64748B'}
                />
                <text
                  x={700}
                  y={74}
                  textAnchor="middle"
                  className={`text-[9.5px] font-semibold ${
                    uvLightOn ? 'fill-slate-300' : 'fill-slate-600'
                  }`}
                >
                  Larger bp
                </text>
                <text
                  x={700}
                  y={386}
                  textAnchor="middle"
                  className={`text-[9.5px] font-semibold ${
                    uvLightOn ? 'fill-slate-300' : 'fill-slate-600'
                  }`}
                >
                  Smaller bp
                </text>
              </g>

              {/* Agarose Gel Slab */}
              <rect
                x={gelLeft}
                y={gelTop}
                width={gelWidth}
                height={gelHeight}
                rx={8}
                fill={uvLightOn ? '#0B1220' : '#E2E8F0'}
                fillOpacity={uvLightOn ? 1 : 0.72}
                stroke={uvLightOn ? '#334155' : '#94A3B8'}
                strokeWidth={1.5}
              />

              {/* Optional Porous Agarose Mesh Overlay */}
              {showMesh && (
                <rect
                  x={gelLeft}
                  y={gelTop}
                  width={gelWidth}
                  height={gelHeight}
                  rx={8}
                  fill="url(#agarose-mesh)"
                />
              )}

              {/* Left Millimetre Scale Ruler (0 mm to 80 mm) */}
              <g>
                {[0, 20, 40, 60, 80].map((mm) => {
                  const y = migrationStartY + (mm / 80) * maxMigrationHeight;
                  return (
                    <g key={mm}>
                      <line
                        x1={gelLeft - 10}
                        y1={y}
                        x2={gelLeft}
                        y2={y}
                        stroke={uvLightOn ? '#64748B' : '#94A3B8'}
                        strokeWidth={1.2}
                      />
                      <text
                        x={gelLeft - 15}
                        y={y + 3.5}
                        textAnchor="end"
                        className={`text-[10px] font-mono tabular-nums ${
                          uvLightOn ? 'fill-slate-400' : 'fill-slate-600'
                        }`}
                      >
                        {mm} mm
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Horizontal Comparison Guide Line when a band is clicked */}
              {selectedBand && uvLightOn && (
                <g>
                  {(() => {
                    const guideY =
                      migrationStartY +
                      (selectedBand.yPercent / 100) * maxMigrationHeight;
                    return (
                      <>
                        <line
                          x1={gelLeft}
                          y1={guideY}
                          x2={gelLeft + gelWidth}
                          y2={guideY}
                          stroke="#FACC15"
                          strokeWidth={1.2}
                          strokeDasharray="4 4"
                        />
                        <text
                          x={gelLeft + gelWidth - 6}
                          y={guideY - 5}
                          textAnchor="end"
                          className="fill-[#FACC15] text-[10px] font-mono font-semibold"
                        >
                          {selectedBand.bp} bp ({selectedBand.migrationMm} mm)
                        </text>
                      </>
                    );
                  })()}
                </g>
              )}

              {/* Lanes, Wells, Loading Dye Front, and Migrating DNA Bands */}
              {GEL_LANES.map((lane, laneIdx) => {
                const cx = getLaneCenterX(laneIdx);
                const isLoaded = loadedLaneIds.includes(lane.id);

                // Visible blue tracking dye migrates slightly faster than 150 bp DNA
                const dyeFrontY =
                  migrationStartY + Math.min(0.96, (runProgress / 100) * 0.96) * maxMigrationHeight;

                return (
                  <g key={lane.id}>
                    {/* Subtle lane separator */}
                    {laneIdx > 0 && (
                      <line
                        x1={gelLeft + (gelWidth / GEL_LANES.length) * laneIdx}
                        y1={gelTop + 10}
                        x2={gelLeft + (gelWidth / GEL_LANES.length) * laneIdx}
                        y2={gelTop + gelHeight - 10}
                        stroke={uvLightOn ? '#1E293B' : '#CBD5E1'}
                        strokeWidth={1}
                        strokeDasharray="3 4"
                      />
                    )}

                    {/* Lane Label above well */}
                    <text
                      x={cx}
                      y={gelTop + 16}
                      textAnchor="middle"
                      className={`text-[10.5px] font-semibold ${
                        uvLightOn ? 'fill-slate-200' : 'fill-slate-800'
                      }`}
                    >
                      {lane.shortLabel}
                    </text>

                    {/* Clickable Sample Well */}
                    <g
                      className={runProgress === 0 ? 'cursor-pointer' : undefined}
                      onClick={() => toggleLoadLane(lane.id)}
                    >
                      <rect
                        x={cx - 28}
                        y={wellY}
                        width={56}
                        height={13}
                        rx={3}
                        fill={
                          isLoaded
                            ? runProgress === 0
                              ? '#1D4ED8'
                              : uvLightOn
                              ? '#1E293B'
                              : '#CBD5E1'
                            : uvLightOn
                            ? '#0F172A'
                            : '#FFFFFF'
                        }
                        stroke={
                          isLoaded
                            ? '#2563EB'
                            : uvLightOn
                            ? '#475569'
                            : '#64748B'
                        }
                        strokeWidth={1.4}
                      />
                      {!isLoaded && runProgress === 0 && (
                        <text
                          x={cx}
                          y={wellY + 26}
                          textAnchor="middle"
                          className="fill-slate-500 text-[9.5px] font-medium"
                        >
                          Click to load
                        </text>
                      )}
                    </g>

                    {/* Visible Blue Loading Dye Front (visible in White Light!) */}
                    {isLoaded && runProgress > 2 && !uvLightOn && (
                      <rect
                        x={cx - 24}
                        y={dyeFrontY}
                        width={48}
                        height={5}
                        rx={2.5}
                        fill="#2563EB"
                        fillOpacity={0.42}
                      />
                    )}

                    {/* DNA Bands (Visible brightly under UV Light; faint ghost outline when UV off so students realise stain + UV is required) */}
                    {isLoaded &&
                      runProgress > 0 &&
                      lane.fragmentsBp.map((bp) => {
                        const targetFrac = getTargetMigrationFraction(bp);
                        const currentFrac = targetFrac * (runProgress / 100);
                        const bandY = migrationStartY + currentFrac * maxMigrationHeight;
                        const isSelected =
                          selectedBand?.laneId === lane.id && selectedBand?.bp === bp;

                        // In natural white light, DNA itself is colourless/invisible
                        if (!uvLightOn) return null;

                        return (
                          <g
                            key={`${lane.id}-${bp}`}
                            className="cursor-pointer"
                            onClick={() => handleSelectBand(lane, bp)}
                          >
                            {/* Fluorescent UV glow halo */}
                            <rect
                              x={cx - 28}
                              y={bandY - 4}
                              width={56}
                              height={10}
                              rx={4}
                              fill={lane.isLadder ? '#38BDF8' : '#34D399'}
                              fillOpacity={isSelected ? 0.45 : 0.22}
                            />
                            {/* Crisp glowing DNA band */}
                            <rect
                              x={cx - 24}
                              y={bandY - 2}
                              width={48}
                              height={6}
                              rx={2.5}
                              fill={
                                isSelected
                                  ? '#FACC15'
                                  : lane.isLadder
                                  ? '#7DD3FC'
                                  : '#6EE7B7'
                              }
                            />
                            {/* Show bp sizes directly on DNA Ladder lane */}
                            {lane.isLadder && runProgress > 25 && (
                              <text
                                x={cx - 32}
                                y={bandY + 3.5}
                                textAnchor="end"
                                className="fill-[#7DD3FC] text-[9.5px] font-mono font-semibold tabular-nums"
                              >
                                {bp}
                              </text>
                            )}
                          </g>
                        );
                      })}
                  </g>
                );
              })}

              {/* Notice overlay in White Light after run finishes */}
              {!uvLightOn && runProgress >= 35 && (
                <g>
                  <rect
                    x={gelLeft + 110}
                    y={gelTop + gelHeight / 2 - 22}
                    width={340}
                    height={44}
                    rx={8}
                    fill="#FFFFFF"
                    fillOpacity={0.93}
                    stroke="#CBD5E1"
                    strokeWidth={1}
                  />
                  <text
                    x={gelLeft + gelWidth / 2}
                    y={gelTop + gelHeight / 2 - 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[11px] font-semibold"
                  >
                    DNA is colourless in white light (only blue tracking dye is visible)
                  </text>
                  <text
                    x={gelLeft + gelWidth / 2}
                    y={gelTop + gelHeight / 2 + 12}
                    textAnchor="middle"
                    className="fill-[#0369A1] text-[10.5px] font-medium"
                  >
                    Switch on the UV Transilluminator above to reveal stained DNA bands
                  </text>
                </g>
              )}
            </svg>

            {/* Band Measurement Inspector */}
            {selectedBand && uvLightOn && (
              <div className="mt-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                <div>
                  <strong className="text-slate-900">{selectedBand.laneLabel}</strong>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  Estimated size:{' '}
                  <strong className="font-mono text-slate-900">{selectedBand.bp} bp</strong>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  Distance from well:{' '}
                  <strong className="font-mono text-slate-900">
                    {selectedBand.migrationMm} mm
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBand(null)}
                  className="text-slate-500 hover:text-slate-900 underline underline-offset-2 font-medium"
                >
                  Clear Ruler
                </button>
              </div>
            )}
          </div>

          {/* Power Supply & Pipetting Control Footer */}
          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/70 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Voltage Slider */}
              <div className="sm:col-span-6">
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="gel-voltage-slider" className="font-medium text-slate-700">
                    DC Power Supply Voltage
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {voltage} V
                  </span>
                </div>
                <input
                  id="gel-voltage-slider"
                  type="range"
                  min={60}
                  max={150}
                  step={10}
                  value={voltage}
                  onChange={(e) => setVoltage(Number(e.target.value))}
                  className="w-full accent-[#0284C7] cursor-pointer"
                />
              </div>

              {/* Action Buttons */}
              <div className="sm:col-span-6 flex flex-wrap sm:justify-end items-center gap-2">
                {runProgress === 0 && !allLoaded && (
                  <button
                    type="button"
                    onClick={handleLoadAll}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
                  >
                    Load All Wells
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStartPause}
                  disabled={loadedLaneIds.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      Pause Current
                    </>
                  ) : (
                    <>
                      {runFinished ? (
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {runFinished ? 'Re-run Gel' : runProgress > 0 ? 'Resume Run' : 'Start Run'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetGel}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT ZONE: Electrophoresis Principles & Interactive Profile Match */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              How Separation Works · OCR A Specification
            </p>
            <h3 className="text-lg font-semibold text-slate-900">
              Why DNA Separates by Fragment Size
            </h3>
          </div>

          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <strong className="text-slate-900 block mb-1">
                1. Charge Drives Movement (− → +)
              </strong>
              Phosphate groups (<span className="font-mono">PO₄³⁻</span>) in the DNA
              sugar-phosphate backbone give every fragment an overall{' '}
              <strong className="text-slate-900">negative charge</strong>. Applying a direct current
              pulls DNA from the wells at the cathode (−) towards the anode (+).
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <strong className="text-slate-900 block mb-1">
                2. Agarose Mesh Sieves by Length
              </strong>
              The porous agarose gel acts as a molecular sieve.{' '}
              <strong className="text-slate-900">Shorter DNA fragments</strong> move faster and
              travel further towards the anode (+), while{' '}
              <strong className="text-slate-900">longer fragments</strong> experience more
              resistance and stay closer to the wells (−).
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <strong className="text-slate-900 block mb-1">
                3. Visualising Colourless DNA Bands
              </strong>
              DNA is invisible under normal light. Fluorescent stains (viewed under{' '}
              <strong className="text-slate-900">UV light</strong>) or{' '}
              <strong className="text-slate-900">Southern blotting</strong> with radioactive/fluorescent
              DNA probes reveal the band positions for comparison against a known{' '}
              <strong className="text-slate-900">DNA ladder</strong>.
            </div>
          </div>

          {/* Interactive DNA Profile Matching Activity */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h4 className="text-xs font-semibold text-slate-900">
              Profile Analysis Task
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Load all wells, run the gel, switch on UV light, and click bands to compare. Which
              reference lane matches the <strong>PCR Amplified Sample</strong>?
            </p>

            <div className="grid grid-cols-3 gap-2">
              {['profile-a', 'profile-b', 'profile-c'].map((id, i) => {
                const label = `Ref ${['A', 'B', 'C'][i]}`;
                const isPicked = matchGuess === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMatchGuess(id)}
                    className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      isPicked
                        ? id === 'profile-b'
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-[#DC2626] text-white border-[#DC2626]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {matchGuess && (
              <div
                className={`p-3 rounded-lg border text-xs leading-relaxed flex items-start gap-2 ${
                  matchGuess === 'profile-b'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                {matchGuess === 'profile-b' ? (
                  <CheckCircle2
                    className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle
                    className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div>
                  {matchGuess === 'profile-b' ? (
                    <>
                      <strong>Correct — Reference B is a full match.</strong> All three STR
                      fragments (750 bp, 420 bp, and 210 bp) migrated identical distances to the PCR
                      sample.
                    </>
                  ) : matchGuess === 'profile-c' ? (
                    <>
                      <strong>Not a full match.</strong> Reference C shares the 420 bp band, but its
                      920 bp and 300 bp fragments do not align with the PCR sample (750 bp and 210
                      bp).
                    </>
                  ) : (
                    <>
                      <strong>No match.</strong> Reference A contains 880 bp, 500 bp, and 190 bp
                      fragments — none match the PCR sample bands.
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
