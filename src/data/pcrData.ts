export type Base = 'A' | 'T' | 'C' | 'G';

export interface DnaBasePair {
  index: number;
  top: Base;
  bottom: Base;
  hBonds: 2 | 3;
}

// 14-bp target DNA sequence (top 5' -> 3', bottom 3' -> 5')
export const TARGET_SEQUENCE: DnaBasePair[] = [
  { index: 0, top: 'A', bottom: 'T', hBonds: 2 },
  { index: 1, top: 'T', bottom: 'A', hBonds: 2 },
  { index: 2, top: 'G', bottom: 'C', hBonds: 3 },
  { index: 3, top: 'C', bottom: 'G', hBonds: 3 },
  { index: 4, top: 'C', bottom: 'G', hBonds: 3 },
  { index: 5, top: 'A', bottom: 'T', hBonds: 2 },
  { index: 6, top: 'T', bottom: 'A', hBonds: 2 },
  { index: 7, top: 'G', bottom: 'C', hBonds: 3 },
  { index: 8, top: 'A', bottom: 'T', hBonds: 2 },
  { index: 9, top: 'C', bottom: 'G', hBonds: 3 },
  { index: 10, top: 'T', bottom: 'A', hBonds: 2 },
  { index: 11, top: 'G', bottom: 'C', hBonds: 3 },
  { index: 12, top: 'C', bottom: 'G', hBonds: 3 },
  { index: 13, top: 'A', bottom: 'T', hBonds: 2 },
];

export const PRIMER_LENGTH = 4; // indices 0..3 for forward primer, 10..13 for reverse primer

export type PcrStepId =
  | 'setup'
  | 'denature-heat'
  | 'denature-split'
  | 'anneal'
  | 'extend'
  | 'complete';

export type StageGroup = 'Preparation' | 'Denaturation' | 'Annealing' | 'Extension';

export interface PcrStepDefinition {
  id: PcrStepId;
  stepNumber: number;
  stageGroup: StageGroup;
  title: string;
  shortLabel: string;
  temperatureC: number;
  tempRangeLabel: string;
  accentHex: string;
  strandSummary: string;
  briefExplanation: string;
  bondStatus: {
    hydrogenBonds: string;
    phosphodiesterBonds: string;
  };
  keyOcrPoints: string[];
  interactivePrompt: string;
}

export const PCR_STEPS: PcrStepDefinition[] = [
  {
    id: 'setup',
    stepNumber: 1,
    stageGroup: 'Preparation',
    title: 'Reaction Mixture Ready',
    shortLabel: '01. Setup',
    temperatureC: 25,
    tempRangeLabel: '25 °C · Ambient',
    accentHex: '#475569',
    strandSummary:
      'Double-stranded target DNA remains intact with complementary bases held together by hydrogen bonds.',
    briefExplanation:
      'The PCR tube holds the target DNA sample, excess forward and reverse DNA primers, free DNA nucleotides (dNTPs), thermostable Taq DNA polymerase, and a pH buffer.',
    bondStatus: {
      hydrogenBonds: 'Intact between complementary base pairs (2 between A=T, 3 between C≡G)',
      phosphodiesterBonds: 'Intact along both antiparallel sugar-phosphate backbones',
    },
    keyOcrPoints: [
      'DNA strands run antiparallel: 5′ → 3′ (top) and 3′ → 5′ (bottom).',
      'Free nucleotides (A, T, C, G) provide raw monomers for new strand synthesis.',
      'Taq polymerase is isolated from thermophilic bacterium Thermus aquaticus.',
    ],
    interactivePrompt:
      'Inspect the intact double-stranded DNA, then advance to heat the reaction to 95 °C.',
  },
  {
    id: 'denature-heat',
    stepNumber: 2,
    stageGroup: 'Denaturation',
    title: 'Denaturation: Breaking Hydrogen Bonds',
    shortLabel: '02. Heat (95 °C)',
    temperatureC: 95,
    tempRangeLabel: '95 °C · Thermal Denaturation',
    accentHex: '#DC2626',
    strandSummary:
      'High thermal energy vibrates the DNA duplex and snaps the weak hydrogen bonds between complementary bases.',
    briefExplanation:
      'Heating the reaction mixture to 95 °C breaks the hydrogen bonds holding the two polynucleotide strands together. Crucially, the strong covalent phosphodiester bonds in each sugar-phosphate backbone do not break.',
    bondStatus: {
      hydrogenBonds: 'Breaking — thermal kinetic energy overcomes A=T and C≡G attractions',
      phosphodiesterBonds: 'Intact — covalent backbone resists 95 °C heat',
    },
    keyOcrPoints: [
      'Hydrogen bonds break at 95 °C, not phosphodiester bonds.',
      'Taq polymerase does not denature at 95 °C because it is thermostable.',
      'No DNA helicase is needed in PCR — heat replaces enzymatic unwinding.',
    ],
    interactivePrompt:
      'Drag the denaturation heat slider or step forward to watch the two strands separate completely.',
  },
  {
    id: 'denature-split',
    stepNumber: 3,
    stageGroup: 'Denaturation',
    title: 'Denaturation: Separated Template Strands',
    shortLabel: '03. Strand Split',
    temperatureC: 95,
    tempRangeLabel: '95 °C · Single-Stranded DNA',
    accentHex: '#DC2626',
    strandSummary:
      'The double helix has separated into two single-stranded template molecules with exposed unpaired bases.',
    briefExplanation:
      'Each original strand now acts as an independent template. Exposing the nitrogenous bases allows short primers and free nucleotides to form complementary base pairs in the next stages.',
    bondStatus: {
      hydrogenBonds: 'Completely broken between original strands',
      phosphodiesterBonds: 'Intact along both separated template strands',
    },
    keyOcrPoints: [
      'One double-stranded molecule produces two single-stranded templates.',
      'Both the 5′ → 3′ strand and 3′ → 5′ strand are exposed for copying.',
      'Next, temperature must drop so primers can bind.',
    ],
    interactivePrompt:
      'Click any exposed base on the template strands to check its complementary pair, then cool to 55 °C.',
  },
  {
    id: 'anneal',
    stepNumber: 4,
    stageGroup: 'Annealing',
    title: 'Annealing: Primers Bind to Template 3′ Ends',
    shortLabel: '04. Anneal (55 °C)',
    temperatureC: 55,
    tempRangeLabel: '55 °C (50–65 °C) · Primer Binding',
    accentHex: '#0284C7',
    strandSummary:
      'Forward and reverse primers form hydrogen bonds with complementary bases at the 3′ end of each template strand.',
    briefExplanation:
      'Cooling to 55 °C allows short, single-stranded DNA primers to anneal (bind) to complementary sequences flanking the target region. Primers prevent the original template strands from simply re-joining and provide the starting point required by Taq polymerase.',
    bondStatus: {
      hydrogenBonds: 'Forming between primers and complementary template 3′ ends',
      phosphodiesterBonds: 'Intact in templates and primers (no new extension yet)',
    },
    keyOcrPoints: [
      'Primers bind by complementary base pairing (A with T, C with G).',
      'They bind at the 3′ ends of opposite template strands because strands are antiparallel.',
      'Primers are present in large excess so they bind faster than template strands can re-anneal.',
    ],
    interactivePrompt:
      'Toggle each primer directly on the stage to lock the Forward and Reverse primers onto their 3′ template ends.',
  },
  {
    id: 'extend',
    stepNumber: 5,
    stageGroup: 'Extension',
    title: 'Extension: Taq Polymerase Synthesises New Strands',
    shortLabel: '05. Extend (72 °C)',
    temperatureC: 72,
    tempRangeLabel: '72 °C · Taq Optimum',
    accentHex: '#059669',
    strandSummary:
      'Taq polymerase adds complementary free nucleotides in the 5′ → 3′ direction, building two new antiparallel strands.',
    briefExplanation:
      'Raising the temperature to 72 °C reaches the optimum for Taq DNA polymerase. Starting from each primer, Taq moves 3′ → 5′ along the template, aligning free nucleotides by complementary base pairing and catalysing phosphodiester bonds along the new backbone.',
    bondStatus: {
      hydrogenBonds: 'Forming between incoming free nucleotides and template bases',
      phosphodiesterBonds: 'Being catalysed by Taq polymerase (condensation reactions)',
    },
    keyOcrPoints: [
      '72 °C is the optimum temperature for Taq DNA polymerase activity.',
      'Synthesis always proceeds 5′ → 3′ on the new strand (so the two enzymes move in opposite directions).',
      'Condensation reactions join adjacent nucleotides via covalent phosphodiester bonds.',
    ],
    interactivePrompt:
      'Use the Taq Extension scrubber or Play Extension to watch nucleotides pair and join base by base.',
  },
  {
    id: 'complete',
    stepNumber: 6,
    stageGroup: 'Extension',
    title: 'Cycle Complete: Two Identical DNA Duplexes',
    shortLabel: '06. 2 DNA Copies',
    temperatureC: 72,
    tempRangeLabel: 'End of Cycle · 2× DNA Copies',
    accentHex: '#059669',
    strandSummary:
      'Two identical double-stranded DNA molecules now exist — each containing one original template strand and one new strand.',
    briefExplanation:
      'One complete thermal cycle doubles the number of target DNA molecules through semi-conservative replication. Repeating this cycle 25–30 times exponentially amplifies millions of copies ready for gel electrophoresis.',
    bondStatus: {
      hydrogenBonds: 'Fully re-formed across both identical DNA duplexes',
      phosphodiesterBonds: 'Complete covalent backbones on all four polynucleotide strands',
    },
    keyOcrPoints: [
      'Each cycle doubles the DNA quantity: N = N₀ × 2ⁿ.',
      'Semi-conservative: each duplex keeps one original strand and one newly synthesised strand.',
      'Amplified DNA fragments can now be separated by size using gel electrophoresis.',
    ],
    interactivePrompt:
      'Run another PCR cycle to observe exponential doubling, or load your amplified DNA into Gel Electrophoresis.',
  },
];

export const BASE_COLORS: Record<
  Base,
  { fill: string; stroke: string; text: string; name: string; complement: Base }
> = {
  A: {
    fill: '#DBEAFE',
    stroke: '#2563EB',
    text: '#1E3A8A',
    name: 'Adenine',
    complement: 'T',
  },
  T: {
    fill: '#FEF3C7',
    stroke: '#D97706',
    text: '#78350F',
    name: 'Thymine',
    complement: 'A',
  },
  C: {
    fill: '#DCFCE7',
    stroke: '#16A34A',
    text: '#14532D',
    name: 'Cytosine',
    complement: 'G',
  },
  G: {
    fill: '#FCE7F3',
    stroke: '#DB2777',
    text: '#831843',
    name: 'Guanine',
    complement: 'C',
  },
};

export interface GelSampleLane {
  id: string;
  laneNumber: number;
  label: string;
  shortLabel: string;
  description: string;
  fragmentsBp: number[];
  isLadder?: boolean;
  isCrimeScene?: boolean;
}

export const GEL_LANES: GelSampleLane[] = [
  {
    id: 'ladder',
    laneNumber: 1,
    label: 'DNA Ladder',
    shortLabel: 'Ladder',
    description: 'Reference fragments of known length (bp) used to estimate unknown fragment sizes.',
    fragmentsBp: [1000, 750, 500, 300, 150],
    isLadder: true,
  },
  {
    id: 'pcr-sample',
    laneNumber: 2,
    label: 'PCR Amplified Sample',
    shortLabel: 'PCR Sample',
    description: 'DNA amplified from the target specimen using PCR primers.',
    fragmentsBp: [750, 420, 210],
    isCrimeScene: true,
  },
  {
    id: 'profile-a',
    laneNumber: 3,
    label: 'Reference A',
    shortLabel: 'Ref A',
    description: 'Individual A STR DNA profile for comparison.',
    fragmentsBp: [880, 500, 190],
  },
  {
    id: 'profile-b',
    laneNumber: 4,
    label: 'Reference B',
    shortLabel: 'Ref B',
    description: 'Individual B STR DNA profile for comparison.',
    fragmentsBp: [750, 420, 210],
  },
  {
    id: 'profile-c',
    laneNumber: 5,
    label: 'Reference C',
    shortLabel: 'Ref C',
    description: 'Individual C STR DNA profile (shares only one band with PCR sample).',
    fragmentsBp: [920, 420, 300],
  },
];

// Logarithmic migration curve: smaller fragments migrate further through agarose mesh
export function getTargetMigrationFraction(bp: number): number {
  const minLog = Math.log10(110);
  const maxLog = Math.log10(1350);
  const current = Math.log10(bp);
  const fraction = (maxLog - current) / (maxLog - minLog);
  return Math.max(0.08, Math.min(0.92, fraction));
}

export interface OcrQuestion {
  id: string;
  topic: 'Denaturation' | 'Annealing' | 'Extension' | 'Amplification' | 'Electrophoresis';
  question: string;
  options: string[];
  correctIndex: number;
  markSchemeExplanation: string;
}

export const OCR_CHECK_QUESTIONS: OcrQuestion[] = [
  {
    id: 'q1',
    topic: 'Denaturation',
    question:
      'During the denaturation stage of PCR at 95 °C, what happens directly to the DNA molecules?',
    options: [
      'Covalent phosphodiester bonds break, splitting DNA into individual nucleotides.',
      'Hydrogen bonds between complementary bases break, separating the duplex into two single template strands.',
      'DNA helicase unwinds the double helix at its optimum temperature.',
      'Primers bind to the 3′ ends of the DNA strands.',
    ],
    correctIndex: 1,
    markSchemeExplanation:
      'OCR A Mark Scheme point: Heating to ~95 °C breaks hydrogen bonds between complementary bases so double-stranded DNA separates into two single-stranded templates. Phosphodiester bonds remain intact and no helicase is used.',
  },
  {
    id: 'q2',
    topic: 'Annealing',
    question:
      'Why is the reaction mixture cooled to roughly 55 °C during the annealing stage rather than left at 95 °C?',
    options: [
      'To activate Taq DNA polymerase at its optimum temperature.',
      'To allow short DNA primers to form hydrogen bonds with complementary sequences on the single-stranded templates.',
      'To break the remaining hydrogen bonds between C and G base pairs.',
      'To cause DNA fragments to sink into agarose gel wells.',
    ],
    correctIndex: 1,
    markSchemeExplanation:
      'OCR A Mark Scheme point: Cooling to 50–65 °C allows primers to anneal (bind) by complementary base pairing via hydrogen bonds. This prevents original strands re-annealing and provides a starting sequence for Taq polymerase.',
  },
  {
    id: 'q3',
    topic: 'Extension',
    question:
      'Why is Taq DNA polymerase used in PCR instead of human DNA polymerase?',
    options: [
      'Human DNA polymerase cannot catalyse phosphodiester bonds.',
      'Taq polymerase is thermostable, so it does not denature at 95 °C and has an optimum around 72 °C.',
      'Taq polymerase does not require primers to begin DNA synthesis.',
      'Taq polymerase synthesises DNA in the 3′ → 5′ direction.',
    ],
    correctIndex: 1,
    markSchemeExplanation:
      'OCR A Mark Scheme point: Taq polymerase (from Thermus aquaticus) is thermostable — its tertiary structure and active site do not denature during the 95 °C denaturation step, so fresh enzyme does not need to be added each cycle.',
  },
  {
    id: 'q4',
    topic: 'Amplification',
    question:
      'Starting with 1 double-stranded target DNA molecule, how many double-stranded DNA molecules are present after 5 complete PCR cycles?',
    options: ['10 molecules', '16 molecules', '25 molecules', '32 molecules'],
    correctIndex: 3,
    markSchemeExplanation:
      'OCR A Mark Scheme point: DNA doubles every cycle following N = N₀ × 2ⁿ. After 5 cycles: 1 × 2⁵ = 32 double-stranded DNA molecules.',
  },
  {
    id: 'q5',
    topic: 'Electrophoresis',
    question:
      'During agarose gel electrophoresis, why do DNA fragments move towards the positive electrode (anode)?',
    options: [
      'Nitrogenous bases carry a strong positive charge that repels the cathode.',
      'Phosphate groups in the sugar-phosphate backbone give DNA an overall negative charge.',
      'Taq polymerase pulls the DNA fragments across the buffer.',
      'Agarose pores push only shorter fragments towards the anode.',
    ],
    correctIndex: 1,
    markSchemeExplanation:
      'OCR A Mark Scheme point: DNA is negatively charged due to the phosphate groups (PO₄³⁻) in its backbone, so when a direct current is applied across the buffer tank, fragments are attracted towards the positively charged anode (+).',
  },
  {
    id: 'q6',
    topic: 'Electrophoresis',
    question:
      'Two amplified DNA fragments measure 210 bp and 750 bp. Which statement correctly describes their separation on an agarose gel?',
    options: [
      'The 750 bp fragment travels further because it has more negatively charged phosphate groups.',
      'Both fragments travel the same distance because voltage is constant across all lanes.',
      'The 210 bp fragment travels further towards the anode (+) because smaller fragments experience less resistance moving through the gel mesh.',
      'The 210 bp fragment remains near the wells (−) because it is too light to move.',
    ],
    correctIndex: 2,
    markSchemeExplanation:
      'OCR A Mark Scheme point: Although longer DNA has more charge, the charge-to-mass ratio is uniform. The agarose gel acts as a molecular sieve, so smaller/shorter fragments (210 bp) experience less drag/resistance and migrate faster and further towards the anode (+).',
  },
];
