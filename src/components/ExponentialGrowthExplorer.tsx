import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface ExponentialGrowthExplorerProps {
  syncedCycles: number;
}

interface CycleStrandVisual {
  id: string;
  topType: 'original' | 'new';
  bottomType: 'original' | 'new';
  isExactTarget: boolean;
}

// Generate visual duplex representations for cycles 0..4
function getDuplexesForCycle(cycle: number): CycleStrandVisual[] {
  const capped = Math.min(4, Math.max(0, cycle));
  const total = Math.pow(2, capped);
  const items: CycleStrandVisual[] = [];

  for (let i = 0; i < total; i++) {
    if (capped === 0) {
      items.push({ id: `c0-${i}`, topType: 'original', bottomType: 'original', isExactTarget: false });
    } else {
      // Only 2 duplexes keep one of the 2 original template strands across all cycles
      const hasOriginalTop = i === 0;
      const hasOriginalBottom = i === total - 1;
      // Exact primer-bounded target fragments first appear at Cycle 3 (2 copies), then 8 at Cycle 4
      const exactTargetCount = capped < 3 ? 0 : Math.pow(2, capped) - 2 * capped;
      const isExactTarget = i >= 1 && i <= exactTargetCount;

      items.push({
        id: `c${capped}-${i}`,
        topType: hasOriginalTop ? 'original' : 'new',
        bottomType: hasOriginalBottom ? 'original' : 'new',
        isExactTarget,
      });
    }
  }
  return items;
}

export const ExponentialGrowthExplorer: React.FC<ExponentialGrowthExplorerProps> = ({
  syncedCycles,
}) => {
  const [selectedCycle, setSelectedCycle] = useState<number>(Math.max(3, Math.min(30, syncedCycles || 3)));
  const [startingCopies, setStartingCopies] = useState<number>(1);

  const totalCopies = startingCopies * Math.pow(2, selectedCycle);
  const visualCycle = Math.min(4, selectedCycle);
  const duplexes = getDuplexesForCycle(visualCycle);
  const exactTargetCopies =
    selectedCycle < 3
      ? 0
      : startingCopies * (Math.pow(2, selectedCycle) - 2 * selectedCycle);

  const milestones = [0, 1, 2, 3, 4, 5, 10, 20, 30];

  return (
    <section id="exponential-growth" className="scroll-mt-20 pt-10 border-t border-slate-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1.5">
            Semi-Conservative Doubling · Formula N = N₀ × 2ⁿ
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Exponential DNA Amplification Across Cycles
          </h2>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span>Starting DNA (N₀):</span>
          <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setStartingCopies((n) => Math.max(1, n - 1))}
              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Decrease starting DNA copies"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="px-3 py-1 font-mono font-semibold text-slate-900 tabular-nums border-x border-slate-200">
              {startingCopies}
            </span>
            <button
              type="button"
              onClick={() => setStartingCopies((n) => Math.min(10, n + 1))}
              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Increase starting DNA copies"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Visual Strand Doubling & Cycle Slider */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          {/* Interactive Cycle Slider */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label htmlFor="cycle-count-slider" className="text-sm font-medium text-slate-800">
                Number of PCR Cycles (n)
              </label>
              <div className="flex items-center gap-3 text-sm font-mono tabular-nums">
                <span className="text-slate-600">
                  Cycle <strong className="text-slate-900">{selectedCycle}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-semibold text-[#059669]">
                  {totalCopies.toLocaleString()} DNA copies
                </span>
              </div>
            </div>

            <input
              id="cycle-count-slider"
              type="range"
              min={0}
              max={30}
              step={1}
              value={selectedCycle}
              onChange={(e) => setSelectedCycle(Number(e.target.value))}
              className="w-full accent-slate-900 cursor-pointer"
            />

            <div className="flex flex-wrap gap-1.5 mt-3">
              {[0, 1, 2, 3, 4, 10, 20, 30].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedCycle(c)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors whitespace-nowrap ${
                    selectedCycle === c
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  n = {c}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Strand Molecule Grid (Cycles 0–4) */}
          <div className="pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-semibold text-slate-900">
                {selectedCycle <= 4
                  ? `Double-Stranded DNA Molecules After Cycle ${selectedCycle} (from 1 starting copy)`
                  : `Molecular Pattern at Cycle 4 (16 copies shown — Cycle ${selectedCycle} produces ${totalCopies.toLocaleString()} total copies)`}
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-1 rounded-full bg-slate-800 inline-block" aria-hidden="true" />
                  Original strand
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-1 rounded-full bg-[#059669] inline-block" aria-hidden="true" />
                  Newly synthesised
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
              {duplexes.map((dup, idx) => (
                <div
                  key={dup.id}
                  className={`bg-white border rounded-lg p-2.5 flex flex-col justify-between ${
                    dup.isExactTarget ? 'border-[#059669]/50' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-2">
                    <span>#{idx + 1}</span>
                    {dup.isExactTarget && (
                      <span className="text-[#047857] font-semibold">Target</span>
                    )}
                  </div>

                  {/* Crisp Mini SVG Duplex */}
                  <svg viewBox="0 0 120 28" className="w-full h-7 block" aria-hidden="true">
                    {/* H-bond rungs */}
                    {[16, 30, 44, 58, 72, 86, 100].map((x) => (
                      <line
                        key={x}
                        x1={x}
                        y1={7}
                        x2={x}
                        y2={21}
                        stroke="#CBD5E1"
                        strokeWidth={1.5}
                        strokeDasharray="2 2"
                      />
                    ))}
                    {/* Top strand */}
                    <line
                      x1={8}
                      y1={7}
                      x2={112}
                      y2={7}
                      stroke={dup.topType === 'original' ? '#1E293B' : '#059669'}
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                    {/* Bottom strand */}
                    <line
                      x1={8}
                      y1={21}
                      x2={112}
                      y2={21}
                      stroke={dup.bottomType === 'original' ? '#1E293B' : '#059669'}
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              Notice that only <strong>2 DNA molecules</strong> ever contain an original parent strand
              (semi-conservative replication). From <strong>Cycle 3 onwards</strong>, exact
              primer-bounded target fragments dominate exponentially — at Cycle {selectedCycle},{' '}
              <strong className="font-mono text-slate-900">
                {exactTargetCopies.toLocaleString()}
              </strong>{' '}
              exact target-length copies exist.
            </p>
          </div>
        </div>

        {/* Right: Tabular Amplification Table & OCR A Calculation */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Amplification Yield Table
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated using N = {startingCopies} × 2ⁿ
            </p>
          </div>

          <div className="overflow-hidden border border-slate-200 rounded-lg">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-3 font-semibold">Cycle (n)</th>
                  <th className="py-2 px-3 font-semibold text-right">Formula</th>
                  <th className="py-2 px-3 font-semibold text-right">DNA Copies</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {milestones.map((m) => {
                  const copies = startingCopies * Math.pow(2, m);
                  const isCurrent = m === selectedCycle;
                  return (
                    <tr
                      key={m}
                      onClick={() => setSelectedCycle(m)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-[#0284C7]/10 text-slate-900 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-3">{m}</td>
                      <td className="py-2 px-3 text-right text-slate-500">
                        {startingCopies} × 2^{m}
                      </td>
                      <td className="py-2 px-3 text-right">{copies.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900 block mb-1">Why amplify before electrophoresis?</strong>
            A tiny sample of DNA (e.g. from a crime scene or cheek swab) is too small to form visible
            bands on a gel. Running 25–30 PCR cycles generates millions to billions of identical
            fragments so bands fluoresce brightly after separation.
          </div>
        </div>
      </div>
    </section>
  );
};
