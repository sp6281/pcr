import { useState } from 'react';
import { PcrSimulator } from './components/PcrSimulator';
import { ExponentialGrowthExplorer } from './components/ExponentialGrowthExplorer';
import { GelElectrophoresisLab } from './components/GelElectrophoresisLab';
import { OcrCheckSection } from './components/OcrCheckSection';

export default function App() {
  const [completedCycles, setCompletedCycles] = useState<number>(0);
  const [labResetKey, setLabResetKey] = useState<number>(0);

  const handleResetLab = () => {
    setCompletedCycles(0);
    setLabResetKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#pcr-simulator"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('pcr-simulator');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            HelixLab PCR
          </a>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#pcr-simulator"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('pcr-simulator');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              PCR Simulator
            </a>
            <a
              href="#exponential-growth"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('exponential-growth');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Amplification
            </a>
            <a
              href="#electrophoresis"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('electrophoresis');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Electrophoresis
            </a>
            <a
              href="#ocr-check"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('ocr-check');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              OCR A Check
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetLab}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Reset Lab
            </button>
          </div>
        </div>
      </header>

      {/* Main Interactive Sandbox Workspace */}
      <main
        key={labResetKey}
        className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12"
      >
        <PcrSimulator
          completedCycles={completedCycles}
          onCompleteCycle={() => setCompletedCycles((c) => c + 1)}
          onGoToElectrophoresis={() => scrollToSection('electrophoresis')}
        />

        <ExponentialGrowthExplorer syncedCycles={completedCycles} />

        <GelElectrophoresisLab />

        <OcrCheckSection />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            HelixLab PCR · A-Level OCR A Biology (H420) · Module 6.1.3 Manipulating Genomes
          </span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('pcr-simulator')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Back to Top
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('electrophoresis')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Gel Electrophoresis
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
