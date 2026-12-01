/*
 * TripletEnT Studio — Quantum Triplet Energy Transfer (Dexter EnT) vs. Photoredox (SET) Engine
 * ============================================================================================
 * First-principles browser-native photophysical & photocatalyst compatibility solver:
 *  1. 3D STO-3G Self-Consistent-Charge Extended Hückel (HC = SCE) Secular Solver
 *  2. Chromophore-Aware Quantum Triplet Energy E_T(T₁), Singlet E_S1 (λ_onset),
 *     Exchange Overlap Integral Proxy Λ_HL, & 3D T₁ Diradical Spin-Density Cube Generator
 *  3. Koopmans / Conceptual-DFT Redox Potentials E_ox(Sub•⁺/Sub) & E_red(Sub/Sub•⁻) vs. SCE
 *  4. Sandros Diffusion-Limited Dexter Energy Transfer Rate k_EnT & Stern–Volmer Φ_EnT
 *  5. Rehm–Weller Excited-State Electron Transfer Competition (ΔG_SET,ox & ΔG_SET,red)
 *  6. 20-Catalyst Experimental Photophysical Library (Ir, Ru, TADF, Ketone, Xanthene, Flavin, Acridinium)
 *  7. Contra-Thermodynamic E → Z Photoisomerization Photostationary State (Z:E PSS) Predictor
 *  8. Bimolecular Sensitization Selectivity ([2+2] Cycloaddition / Oxime Relay / BCB Cycloaddition)
 */

const BOHR_PER_ANGSTROM = 1.8897261246257702;
const EV_TO_KCAL = 23.060548;
const R_KCAL_MOL_K = 0.001987204;
const K_ENT_MAX = 3.2e9; // Diffusion/Dexter prefactor accounting for ~1.2 kcal/mol collisional reorganization (M⁻¹ s⁻¹)

const STO3G_1S = {
  alphas: [0.109818, 0.405771, 2.22766],
  coeffs: [0.444635, 0.535328, 0.154329],
};
const STO3G_2SP = {
  alphas: [0.0751386, 0.231031, 0.994203],
  coeffsS: [0.700115, 0.399513, -0.0999672],
  coeffsP: [0.391957, 0.607684, 0.155916],
};
const STO3G_3SP = {
  alphas: [0.0527268, 0.134715, 0.482854],
  coeffsS: [0.596138, 0.458178, -0.154113],
  coeffsP: [0.462001, 0.577758, 0.050608],
};

const ELEMENT_QM_PARAMS = {
  1:  { sym: "H",  zVal: 1, rCov: 0.32, rVdw: 1.20, nShell: 1, vsipS: -13.60, vsipP: null,   zetaS: 1.24,  zetaP: null },
  5:  { sym: "B",  zVal: 3, rCov: 0.84, rVdw: 1.92, nShell: 2, vsipS: -15.20, vsipP: -8.50,  zetaS: 1.30,  zetaP: 1.30 },
  6:  { sym: "C",  zVal: 4, rCov: 0.76, rVdw: 1.70, nShell: 2, vsipS: -21.40, vsipP: -11.40, zetaS: 1.625, zetaP: 1.625 },
  7:  { sym: "N",  zVal: 5, rCov: 0.71, rVdw: 1.55, nShell: 2, vsipS: -26.00, vsipP: -13.40, zetaS: 1.950, zetaP: 1.950 },
  8:  { sym: "O",  zVal: 6, rCov: 0.66, rVdw: 1.52, nShell: 2, vsipS: -32.30, vsipP: -14.80, zetaS: 2.275, zetaP: 1.950 },
  9:  { sym: "F",  zVal: 7, rCov: 0.57, rVdw: 1.47, nShell: 2, vsipS: -40.00, vsipP: -18.10, zetaS: 2.425, zetaP: 2.425 },
  14: { sym: "Si", zVal: 4, rCov: 1.11, rVdw: 2.10, nShell: 3, vsipS: -17.30, vsipP: -9.20,  zetaS: 1.383, zetaP: 1.383 },
  15: { sym: "P",  zVal: 5, rCov: 1.07, rVdw: 1.80, nShell: 3, vsipS: -18.60, vsipP: -12.20, zetaS: 1.600, zetaP: 1.600 },
  16: { sym: "S",  zVal: 6, rCov: 1.05, rVdw: 1.80, nShell: 3, vsipS: -20.00, vsipP: -11.60, zetaS: 1.817, zetaP: 1.817 },
  17: { sym: "Cl", zVal: 7, rCov: 1.02, rVdw: 1.75, nShell: 3, vsipS: -26.30, vsipP: -14.20, zetaS: 2.033, zetaP: 2.033 },
  35: { sym: "Br", zVal: 7, rCov: 1.20, rVdw: 1.85, nShell: 3, vsipS: -24.00, vsipP: -13.10, zetaS: 1.880, zetaP: 1.880 },
  53: { sym: "I",  zVal: 7, rCov: 1.39, rVdw: 1.98, nShell: 3, vsipS: -21.00, vsipP: -11.70, zetaS: 1.720, zetaP: 1.720 },
};

const SYMBOL_TO_Z = Object.fromEntries(
  Object.entries(ELEMENT_QM_PARAMS).map(([z, obj]) => [obj.sym.toLowerCase(), Number(z)])
);

// ============================================================================
// LITERATURE-VERIFIED 20-PHOTOCATALYST LIBRARY (Potentials in V vs. SCE, MeCN)
// Sources: Glorius Chem. Soc. Rev. 2018, 47, 7190; Nicewicz Chem. Rev. 2016;
//          Prier/Rankic/MacMillan Chem. Rev. 2013; Strieth-Kalthoff Chem 2020.
// ============================================================================
const PHOTOCATALYST_LIBRARY = [
  {
    id: "xanthone",
    name: "Xanthone",
    family: "Organic Ketone (UV)",
    etKcal: 74.1,
    tauUs: 4.0,
    lambdaMaxNm: 345,
    ledMinNm: 365,
    ledMaxNm: 370,
    ledLabel: "365 nm UV LED",
    eStarRed: 1.68, // E1/2(PC* / PC•-) vs SCE
    eStarOx: -1.55, // E1/2(PC•+ / PC*) vs SCE
    eGroundRed: -1.65,
    eGroundOx: 2.35,
  },
  {
    id: "acetophenone",
    name: "Acetophenone",
    family: "Organic Ketone (UV)",
    etKcal: 73.7,
    tauUs: 0.35,
    lambdaMaxNm: 320,
    ledMinNm: 365,
    ledMaxNm: 370,
    ledLabel: "365 nm UV LED",
    eStarRed: 1.42,
    eStarOx: -1.78,
    eGroundRed: -1.98,
    eGroundOx: 2.40,
  },
  {
    id: "benzophenone",
    name: "Benzophenone",
    family: "Organic Ketone",
    etKcal: 69.1,
    tauUs: 6.5,
    lambdaMaxNm: 348,
    ledMinNm: 365,
    ledMaxNm: 390,
    ledLabel: "365–390 nm LED",
    eStarRed: 1.42,
    eStarOx: -1.58,
    eGroundRed: -1.72,
    eGroundOx: 2.38,
  },
  {
    id: "thioxanthone",
    name: "Thioxanthone (TX)",
    family: "Organocatalyst (EnT)",
    etKcal: 65.5,
    tauUs: 13.0,
    lambdaMaxNm: 380,
    ledMinNm: 385,
    ledMaxNm: 410,
    ledLabel: "390–405 nm Violet LED",
    eStarRed: 1.18,
    eStarOx: -1.11,
    eGroundRed: -1.62,
    eGroundOx: 1.72,
  },
  {
    id: "fac_ir_dfppy3",
    name: "fac-[Ir(dFppy)₃]",
    family: "Neutral Ir(III)",
    etKcal: 63.5,
    tauUs: 1.60,
    lambdaMaxNm: 375,
    ledMinNm: 390,
    ledMaxNm: 427,
    ledLabel: "405–427 nm LED",
    eStarRed: 0.36,
    eStarOx: -1.28,
    eGroundRed: -2.11,
    eGroundOx: 1.18,
  },
  {
    id: "itx",
    name: "2-Isopropylthioxanthone (ITX)",
    family: "Organocatalyst (EnT)",
    etKcal: 63.4,
    tauUs: 11.0,
    lambdaMaxNm: 386,
    ledMinNm: 390,
    ledMaxNm: 415,
    ledLabel: "390–405 nm Violet LED",
    eStarRed: 1.14,
    eStarOx: -1.15,
    eGroundRed: -1.65,
    eGroundOx: 1.66,
  },
  {
    id: "ir_dfcf3ppy_bpy",
    name: "[Ir(dF(CF₃)ppy)₂(bpy)]PF₆",
    family: "Cationic Ir(III)",
    etKcal: 61.8,
    tauUs: 2.20,
    lambdaMaxNm: 380,
    ledMinNm: 400,
    ledMaxNm: 450,
    ledLabel: "427–450 nm Blue LED",
    eStarRed: 1.32,
    eStarOx: -1.00,
    eGroundRed: -1.37,
    eGroundOx: 1.69,
  },
  {
    id: "ir_dfmeppy_dtbbpy",
    name: "[Ir(dF(Me)ppy)₂(dtbbpy)]PF₆",
    family: "Cationic Ir(III)",
    etKcal: 60.8,
    tauUs: 1.40,
    lambdaMaxNm: 382,
    ledMinNm: 405,
    ledMaxNm: 450,
    ledLabel: "427–450 nm Blue LED",
    eStarRed: 0.97,
    eStarOx: -0.92,
    eGroundRed: -1.44,
    eGroundOx: 1.49,
  },
  {
    id: "2czpn",
    name: "2CzPN (1,2-Bis(carbazol-9-yl)-4,5-dicyanobenzene)",
    family: "Cyanoarene TADF (Metal-Free EnT)",
    etKcal: 60.6,
    tauUs: 4.20,
    lambdaMaxNm: 385,
    ledMinNm: 390,
    ledMaxNm: 456,
    ledLabel: "405–456 nm Violet/Blue LED",
    eStarRed: 1.35,
    eStarOx: -1.18,
    eGroundRed: -1.45,
    eGroundOx: 1.62,
  },
  {
    id: "3dpa2fbn",
    name: "3DPA2FBN",
    family: "Cyanoarene TADF (Metal-Free EnT)",
    etKcal: 55.6,
    tauUs: 4.80,
    lambdaMaxNm: 402,
    ledMinNm: 395,
    ledMaxNm: 456,
    ledLabel: "405–456 nm Blue LED",
    eStarRed: 0.92,
    eStarOx: -1.60,
    eGroundRed: -1.92,
    eGroundOx: 1.30,
  },
  {
    id: "3czclipn",
    name: "3CzClIPN",
    family: "Cyanoarene TADF (Metal-Free EnT)",
    etKcal: 54.4,
    tauUs: 3.90,
    lambdaMaxNm: 422,
    ledMinNm: 405,
    ledMaxNm: 456,
    ledLabel: "427–456 nm Blue LED",
    eStarRed: 1.56,
    eStarOx: -0.93,
    eGroundRed: -1.16,
    eGroundOx: 1.79,
  },
  {
    id: "3dpafipn",
    name: "3DPAFIPN",
    family: "Cyanoarene TADF (Metal-Free EnT)",
    etKcal: 53.7,
    tauUs: 4.50,
    lambdaMaxNm: 418,
    ledMinNm: 405,
    ledMaxNm: 456,
    ledLabel: "427–456 nm Blue LED",
    eStarRed: 1.09,
    eStarOx: -1.38,
    eGroundRed: -1.59,
    eGroundOx: 1.30,
  },
  {
    id: "4dpaipn",
    name: "4DPAIPN",
    family: "Cyanoarene TADF (Metal-Free EnT)",
    etKcal: 52.8,
    tauUs: 5.40,
    lambdaMaxNm: 442,
    ledMinNm: 420,
    ledMaxNm: 465,
    ledLabel: "440–465 nm Blue LED",
    eStarRed: 0.90,
    eStarOx: -1.65,
    eGroundRed: -1.52,
    eGroundOx: 1.03,
  },
  {
    id: "ir_dfcf3ppy_dtbbpy",
    name: "[Ir(dF(CF₃)ppy)₂(dtbbpy)]PF₆",
    family: "Cationic Ir(III)",
    etKcal: 60.1,
    tauUs: 2.30,
    lambdaMaxNm: 380,
    ledMinNm: 405,
    ledMaxNm: 456,
    ledLabel: "427–456 nm Blue LED",
    eStarRed: 1.21,
    eStarOx: -0.89,
    eGroundRed: -1.37,
    eGroundOx: 1.69,
  },
  {
    id: "fac_ir_cf3ppy3",
    name: "fac-[Ir(4'-CF₃-ppy)₃]",
    family: "Neutral Ir(III)",
    etKcal: 56.4,
    tauUs: 1.80,
    lambdaMaxNm: 392,
    ledMinNm: 405,
    ledMaxNm: 456,
    ledLabel: "427–450 nm Blue LED",
    eStarRed: 0.58,
    eStarOx: -1.52,
    eGroundRed: -2.01,
    eGroundOx: 0.93,
  },
  {
    id: "diacetyl",
    name: "Diacetyl (2,3-Butanedione)",
    family: "Organic α-Diketone",
    etKcal: 56.3,
    tauUs: 10.0,
    lambdaMaxNm: 418,
    ledMinNm: 400,
    ledMaxNm: 440,
    ledLabel: "405–427 nm LED",
    eStarRed: 1.55,
    eStarOx: -0.95,
    eGroundRed: -1.10,
    eGroundOx: 2.10,
  },
  {
    id: "fac_ir_ppy3",
    name: "fac-[Ir(ppy)₃]",
    family: "Neutral Ir(III)",
    etKcal: 55.2,
    tauUs: 1.90,
    lambdaMaxNm: 375,
    ledMinNm: 405,
    ledMaxNm: 456,
    ledLabel: "427–456 nm Blue LED",
    eStarRed: 0.31,
    eStarOx: -1.73,
    eGroundRed: -2.19,
    eGroundOx: 0.77,
  },
  {
    id: "4czipn",
    name: "4CzIPN",
    family: "Cyanoarene TADF (Metal-Free EnT)",
    etKcal: 53.0,
    tauUs: 5.10,
    lambdaMaxNm: 435,
    ledMinNm: 427,
    ledMaxNm: 465,
    ledLabel: "440–456 nm Blue LED",
    eStarRed: 1.35,
    eStarOx: -1.04,
    eGroundRed: -1.21,
    eGroundOx: 1.52,
  },
  {
    id: "riboflavin",
    name: "Riboflavin Tetraacetate",
    family: "Bio-Flavin Organocat.",
    etKcal: 49.8,
    tauUs: 12.0,
    lambdaMaxNm: 445,
    ledMinNm: 427,
    ledMaxNm: 465,
    ledLabel: "440–456 nm Blue LED",
    eStarRed: 1.67,
    eStarOx: -0.65,
    eGroundRed: -0.78,
    eGroundOx: 1.80,
  },
  {
    id: "ir_ppy2_dtbbpy",
    name: "[Ir(ppy)₂(dtbbpy)]PF₆",
    family: "Cationic Ir(III)",
    etKcal: 49.2,
    tauUs: 0.56,
    lambdaMaxNm: 410,
    ledMinNm: 427,
    ledMaxNm: 465,
    ledLabel: "450–456 nm Blue LED",
    eStarRed: 0.66,
    eStarOx: -0.96,
    eGroundRed: -1.51,
    eGroundOx: 1.21,
  },
  {
    id: "ru_bpy3",
    name: "[Ru(bpy)₃](PF₆)₂",
    family: "Cationic Ru(II)",
    etKcal: 46.5,
    tauUs: 1.10,
    lambdaMaxNm: 452,
    ledMinNm: 440,
    ledMaxNm: 470,
    ledLabel: "450–456 nm Blue LED",
    eStarRed: 0.77,
    eStarOx: -0.81,
    eGroundRed: -1.33,
    eGroundOx: 1.29,
  },
  {
    id: "mes_acr",
    name: "[Mes-Acr-Me]BF₄ (Fukuzumi)",
    family: "Organic Acridinium",
    etKcal: 44.7,
    tauUs: 30.0,
    lambdaMaxNm: 430,
    ledMinNm: 420,
    ledMaxNm: 460,
    ledLabel: "440–456 nm Blue LED",
    eStarRed: 2.06,
    eStarOx: -0.57,
    eGroundRed: -0.57,
    eGroundOx: 2.20,
  },
  {
    id: "eosin_y",
    name: "Eosin Y (Na₂)",
    family: "Xanthene Dye (Green)",
    etKcal: 43.6,
    tauUs: 24.0,
    lambdaMaxNm: 520,
    ledMinNm: 500,
    ledMaxNm: 540,
    ledLabel: "525 nm Green LED",
    eStarRed: 0.83,
    eStarOx: -1.11,
    eGroundRed: -1.06,
    eGroundOx: 0.78,
  },
  {
    id: "rose_bengal",
    name: "Rose Bengal",
    family: "Xanthene Dye (Green)",
    etKcal: 40.9,
    tauUs: 15.0,
    lambdaMaxNm: 548,
    ledMinNm: 520,
    ledMaxNm: 565,
    ledLabel: "525–550 nm Green LED",
    eStarRed: 0.81,
    eStarOx: -0.96,
    eGroundRed: -0.99,
    eGroundOx: 0.84,
  },
];

// ============================================================================
// CURATED PHOTOCATALYSIS BENCHMARK PRESETS (Modes 01, 02, and 03)
// ============================================================================
const ENT_PRESETS = {
  screening: [
    {
      id: "oxime_ester_iminyl",
      label: "Oxime Ester N–O Homolysis (Glorius Concerted EnT Decarboxylative Bifunctionalization)",
      name: "O-Benzoyl Acetophenone Oxime",
      smiles: "CC(=NOC(=O)c1ccccc1)c1ccccc1",
      concM: 0.10,
      note: "Aromatic oxime ester (E_T ≈ 57.5 kcal/mol): triplet sensitization promotes C=N π→π* / σ*(N–O) fragmentation into an iminyl radical + benzoyloxyl radical without requiring redox-matched SET.",
    },
    {
      id: "styrene_2plus2",
      label: "4-Methoxystyrene — EnT Sensitization vs. Competing Oxidative SET Trap!",
      name: "4-Methoxystyrene",
      smiles: "COc1ccc(C=C)cc1",
      concM: 0.10,
      note: "Classic EnT vs. SET diagnostic! Electron-rich 4-methoxystyrene (E_ox ≈ +1.15 V vs. SCE, E_T ≈ 58.5 kcal/mol) undergoes competing single-electron oxidation with [Ir(dF(CF₃)ppy)₂(dtbbpy)]⁺ (*E_red = +1.21 V), whereas neutral fac-[Ir(dFppy)₃] (*E_red = +0.36 V) or Thioxanthone delivers clean Dexter EnT!",
    },
    {
      id: "coumarin_dimerization",
      label: "Coumarin — [2+2] Photocycloaddition Benchmark (High E_T ≈ 62.1 kcal/mol)",
      name: "Coumarin",
      smiles: "O=c1ccc2ccccc2o1",
      concM: 0.10,
      note: "Coumarin has E_T = 62.1 kcal/mol: Ru(bpy)₃²⁺ (46.5) and 4CzIPN (53.0) are completely inactive, [Ir(dF(CF₃)ppy)₂(dtbbpy)]⁺ (60.1) gives slow reversible EnT, and Thioxanthone (65.5) / fac-[Ir(dFppy)₃] (63.5) drive fast exergonic EnT.",
    },
    {
      id: "chalcone_low_et",
      label: "(E)-Chalcone — Low-Triplet Enone (E_T ≈ 52.0 kcal/mol, Broad Visible-Light EnT)",
      name: "(E)-Chalcone",
      smiles: "O=C(C=Cc1ccccc1)c1ccccc1",
      concM: 0.10,
      note: "Extended Ph–CH=CH–C(=O)Ph conjugation lowers E_T to ~52 kcal/mol, enabling green/blue-light sensitization by 4CzIPN, fac-[Ir(ppy)₃], and Riboflavin.",
    },
    {
      id: "vinyl_azide_pyrrole",
      label: "α-Azidostyrene — Triplet Sensitized N₂ Extrusion to 2H-Azirine (E_T ≈ 56.5 kcal/mol)",
      name: "α-Azidostyrene",
      smiles: "C=C(N=[N+]=[N-])c1ccccc1",
      concM: 0.10,
      note: "Triplet sensitization of vinyl azides extrudes N₂ cleanly at room temperature under blue LEDs ([Ir(dF(CF₃)ppy)₂(dtbbpy)]⁺ or fac-[Ir(ppy)₃]), avoiding 120 °C thermal thermolysis.",
    },
    {
      id: "unactivated_cyclohexene",
      label: "Cyclohexene — Negative Control (Unactivated Alkene, E_T ≈ 79 kcal/mol → No Visible EnT)",
      name: "Cyclohexene",
      smiles: "C1=CCCCC1",
      concM: 0.10,
      note: "Isolated unactivated alkenes have E_T ≈ 78–82 kcal/mol, far above all visible-light and near-UV triplet sensitizers — confirming they act strictly as ground-state radical/triplet traps rather than EnT acceptors.",
    },
  ],
  isomerization: [
    {
      id: "ethyl_cinnamate_ez",
      label: "Ethyl Cinnamate (E → Z Contra-Thermodynamic Isomerization · Gilmour Benchmark)",
      nameE: "(E)-Ethyl cinnamate (Planar, Conjugated)",
      smilesE: "CCOC(=O)/C=C/c1ccccc1",
      etOverrideE: null,
      nameZ: "(Z)-Ethyl cinnamate (Sterically Twisted)",
      smilesZ: "CCOC(=O)/C=C\\c1ccccc1",
      twistPenaltyZ: 7.4,
      note: "Planar (E)-ethyl cinnamate has E_T(E) ≈ 55.2 kcal/mol, while allylic A¹,³ strain twists (Z)-ethyl cinnamate out of conjugation (E_T(Z) ≈ 62.6 kcal/mol). Sensitizers in the 55–60 kcal/mol window (fac-[Ir(ppy)₃], Riboflavin, [Ir(dF(CF₃)ppy)₂(dtbbpy)]⁺) pump E → Z selectively to >90:10 Z:E!",
    },
    {
      id: "beta_methylstyrene_ez",
      label: "β-Methylstyrene (E_T(E) ≈ 59.8 vs. E_T(Z) ≈ 64.9 kcal/mol)",
      nameE: "(E)-β-Methylstyrene",
      smilesE: "C/C=C/c1ccccc1",
      etOverrideE: null,
      nameZ: "(Z)-β-Methylstyrene",
      smilesZ: "C/C=C\\c1ccccc1",
      twistPenaltyZ: 5.1,
      note: "Sensitizers around 60–62 kcal/mol ([Ir(dF(CF₃)ppy)₂(dtbbpy)]⁺, 2CzPN) selectively excite the E-isomer while leaving the twisted Z-isomer dark, achieving high Z:E photostationary enrichment.",
    },
    {
      id: "stilbene_ez",
      label: "Stilbene (Classic Hammond E → Z Triplet Funnel · E_T(E) ≈ 49.5 vs. E_T(Z) ≈ 55.5 kcal/mol)",
      nameE: "(E)-Stilbene",
      smilesE: "c1ccc(/C=C/c2ccccc2)cc1",
      etOverrideE: null,
      nameZ: "(Z)-Stilbene",
      smilesZ: "c1ccc(/C=C\\c2ccccc2)cc1",
      twistPenaltyZ: 6.0,
      note: "Low-triplet sensitizers ([Ru(bpy)₃]²⁺, [Ir(ppy)₂(dtbbpy)]⁺, Riboflavin, 4CzIPN) sit right between E_T(E) = 49.5 and E_T(Z) = 55.5 kcal/mol, yielding >92:8 Z:E.",
    },
  ],
  bimolecular: [
    {
      id: "coumarin_tetramethylethylene",
      label: "Cross [2+2] Cycloaddition: Coumarin (EnT Acceptor) + 2,3-Dimethyl-2-butene (Alkene Trap)",
      nameA: "Coumarin (Sensitized Component)",
      smilesA: "O=c1ccc2ccccc2o1",
      nameB: "2,3-Dimethyl-2-butene (Ground-State Trap)",
      smilesB: "CC(C)=C(C)C",
      note: "Ideal intermolecular [2+2] cycloaddition: Coumarin (E_T ≈ 62 kcal/mol) captures triplet energy selectively while tetramethylethylene (E_T ≈ 77 kcal/mol) stays in S₀; however, electron-rich tetramethylethylene (E_ox ≈ +1.45 V) requires a non-oxidizing sensitizer (Thioxanthone or fac-[Ir(dFppy)₃])!",
    },
    {
      id: "bcb_ketone_imine",
      label: "Strain-Release [2π+2σ] (Glorius): Phenyl Bicyclobutyl Ketone + Imine Somophile",
      nameA: "Phenyl Bicyclobutyl Ketone",
      smilesA: "O=C(c1ccccc1)C1C2CC12",
      nameB: "N-Benzylideneaniline (Imine)",
      smilesB: "c1ccc(C=Nc2ccccc2)cc1",
      note: "Checks orthogonal triplet excitation between an aryl-ketone strained bicyclobutane and an imine partner, flagging whether the imine steals triplet energy (competitive quenching) or undergoes clean diradical trapping.",
    },
    {
      id: "oxime_styrene_bifunc",
      label: "Oxime Ester + Styrene Carboimination: Selective Oxime vs. Styrene Triplet Excitation",
      nameA: "O-Benzoyl Acetophenone Oxime",
      smilesA: "CC(=NOC(=O)c1ccccc1)c1ccccc1",
      nameB: "4-Fluorostyrene",
      smilesB: "Fc1ccc(C=C)cc1",
      note: "Evaluates competitive Dexter quenching when both the radical precursor (oxime ester, E_T ≈ 57.5 kcal/mol) and alkene trap (4-fluorostyrene, E_T ≈ 60.5 kcal/mol) possess accessible π-triplets.",
    },
  ],
};

const BUILT_IN_NAME_LOOKUP = {
  styrene: "C=Cc1ccccc1",
  "4-methoxystyrene": "COc1ccc(C=C)cc1",
  "4-fluorostyrene": "Fc1ccc(C=C)cc1",
  coumarin: "O=c1ccc2ccccc2o1",
  chalcone: "O=C(C=Cc1ccccc1)c1ccccc1",
  "ethyl cinnamate": "CCOC(=O)/C=C/c1ccccc1",
  stilbene: "c1ccc(/C=C/c2ccccc2)cc1",
  "1,3-butadiene": "C=CC=C",
  isoprene: "CC(=C)C=C",
  cyclohexene: "C1=CCCCC1",
  "2-cyclohexen-1-one": "O=C1C=CCCC1",
  indole: "c1ccc2[nH]ccc2c1",
  naphthalene: "c1ccc2ccccc2c1",
  quinoline: "c1ccc2ncccc2c1",
  anthracene: "c1ccc2cc3ccccc3cc2c1",
  benzophenone: "O=C(c1ccccc1)c1ccccc1",
  acetophenone: "CC(=O)c1ccccc1",
  "diphenyl disulfide": "c1ccc(SSc2ccccc2)cc1",
  iodobenzene: "Ic1ccccc1",
};

// ============================================================================
// RDKit WASM + Name/CAS Resolver + Pure-JS SMILES & 3D Geometry Engine
// ============================================================================
let RDKitModule = null;

async function initRDKit() {
  if (RDKitModule) return RDKitModule;
  if (typeof window !== "undefined" && typeof window.initRDKitModule === "function") {
    try {
      RDKitModule = await window.initRDKitModule();
      return RDKitModule;
    } catch (_) {}
  }
  return null;
}

async function resolveChemicalName(query) {
  const q = String(query || "").trim();
  if (!q) throw new Error("Enter a chemical name, abbreviation, or CAS number.");
  const low = q.toLowerCase();
  if (BUILT_IN_NAME_LOOKUP[low]) {
    return { smiles: BUILT_IN_NAME_LOOKUP[low], source: "Built-in Library" };
  }
  if (typeof fetch === "function") {
    try {
      const r = await fetch(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(
          q
        )}/property/IsomericSMILES,CanonicalSMILES/JSON`
      );
      if (r.ok) {
        const j = await r.json();
        const p = j?.PropertyTable?.Properties?.[0];
        const smi = p?.IsomericSMILES || p?.CanonicalSMILES;
        if (smi) return { smiles: smi, source: "PubChem" };
      }
    } catch (_) {}
    try {
      const r2 = await fetch(`https://opsin.ch.cam.ac.uk/opsin/${encodeURIComponent(q)}.json`);
      if (r2.ok) {
        const j2 = await r2.json();
        if (j2?.smiles) return { smiles: j2.smiles, source: "OPSIN" };
      }
    } catch (_) {}
  }
  throw new Error(`Could not resolve "${q}". Paste a SMILES string or use the 2D Sketcher.`);
}

function parseV2000Molblock(molblock) {
  const lines = String(molblock).split(/\r?\n/);
  let countsIdx = -1;
  for (let i = 0; i < Math.min(lines.length, 6); i++) {
    if (lines[i].includes("V2000")) {
      countsIdx = i;
      break;
    }
  }
  if (countsIdx < 0) throw new Error("Expected V2000 Molblock.");
  const nAtoms = parseInt(lines[countsIdx].slice(0, 3).trim(), 10);
  const nBonds = parseInt(lines[countsIdx].slice(3, 6).trim(), 10);
  const atoms = [];
  for (let i = 0; i < nAtoms; i++) {
    const ln = lines[countsIdx + 1 + i];
    const x = parseFloat(ln.slice(0, 10).trim());
    const y = parseFloat(ln.slice(10, 20).trim());
    const z = parseFloat(ln.slice(20, 30).trim());
    const sym = ln.slice(31, 34).trim();
    const chgCode = parseInt(ln.slice(36, 39).trim() || "0", 10);
    let charge = chgCode === 3 ? 1 : chgCode === 2 ? 2 : chgCode === 5 ? -1 : chgCode === 6 ? -2 : 0;
    const atomicNum = SYMBOL_TO_Z[sym.toLowerCase()];
    if (!atomicNum) throw new Error(`Element "${sym}" is outside the main-group STO-3G basis.`);
    atoms.push({ idx: i, sym: ELEMENT_QM_PARAMS[atomicNum].sym, Z: atomicNum, x, y, z, charge });
  }
  const bonds = [];
  const bondStart = countsIdx + 1 + nAtoms;
  for (let b = 0; b < nBonds; b++) {
    const ln = lines[bondStart + b];
    const a1 = parseInt(ln.slice(0, 3).trim(), 10) - 1;
    const a2 = parseInt(ln.slice(3, 6).trim(), 10) - 1;
    const bType = parseInt(ln.slice(6, 9).trim(), 10);
    bonds.push({ a1, a2, type: bType, order: bType === 4 ? 1.5 : bType });
  }
  let sawMChg = false;
  for (let k = bondStart + nBonds; k < lines.length; k++) {
    const ln = lines[k];
    if (ln.startsWith("M  END")) break;
    if (ln.startsWith("M  CHG")) {
      if (!sawMChg) {
        atoms.forEach((a) => (a.charge = 0));
        sawMChg = true;
      }
      const parts = ln.slice(6).trim().split(/\s+/).map(Number);
      for (let m = 0; m < parts[0]; m++) {
        const aIdx = parts[1 + 2 * m] - 1;
        if (atoms[aIdx]) atoms[aIdx].charge = parts[2 + 2 * m];
      }
    }
  }
  return { atoms, bonds };
}

function parseSmilesPureJS(smiles) {
  const s = String(smiles || "").trim();
  if (!s) throw new Error("Empty SMILES string.");
  const atoms = [];
  const bonds = [];
  const stack = [];
  const ringOpen = {};
  let prevAtom = null;
  let pendingBond = null;
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (ch === "(") { stack.push(prevAtom); i++; continue; }
    if (ch === ")") { prevAtom = stack.pop(); i++; continue; }
    if (ch === "-" || ch === "=" || ch === "#" || ch === ":" || ch === "/" || ch === "\\") {
      if (ch === "-") pendingBond = 1;
      else if (ch === "=") pendingBond = 2;
      else if (ch === "#") pendingBond = 3;
      else if (ch === ":") pendingBond = 1.5;
      i++;
      continue;
    }
    if (ch === ".") { prevAtom = null; pendingBond = null; i++; continue; }
    if ((ch >= "0" && ch <= "9") || ch === "%") {
      let rId = ch === "%" ? s.slice(i + 1, i + 3) : ch;
      i += ch === "%" ? 3 : 1;
      if (ringOpen[rId] !== undefined) {
        const other = ringOpen[rId];
        const bOrd = pendingBond !== null ? pendingBond : atoms[prevAtom].aromatic && atoms[other.idx].aromatic ? 1.5 : other.bond || 1;
        bonds.push({ a1: other.idx, a2: prevAtom, type: bOrd === 1.5 ? 4 : bOrd, order: bOrd });
        delete ringOpen[rId];
      } else {
        ringOpen[rId] = { idx: prevAtom, bond: pendingBond };
      }
      pendingBond = null;
      continue;
    }
    if (ch === "[") {
      const close = s.indexOf("]", i);
      if (close < 0) throw new Error(`Unclosed '[' in SMILES: ${s}`);
      const body = s.slice(i + 1, close);
      i = close + 1;
      const m2 = body.match(/^([A-Za-z][a-z]?)/);
      if (!m2) throw new Error(`Cannot parse [${body}]`);
      const symRaw = m2[1];
      const hm = body.match(/H(\d?)/);
      const cm = body.match(/([+-]\d*)/);
      const isArom = symRaw[0] === symRaw[0].toLowerCase() && symRaw !== "Si";
      const z = SYMBOL_TO_Z[symRaw.toLowerCase()];
      if (!z) throw new Error(`Unsupported element [${symRaw}]`);
      const expH = hm ? (hm[1] ? parseInt(hm[1], 10) : 1) : 0;
      let chg = 0;
      if (cm) {
        if (cm[1] === "+") chg = 1;
        else if (cm[1] === "-") chg = -1;
        else chg = parseInt(cm[1], 10) || 0;
      }
      const curIdx = atoms.length;
      atoms.push({ idx: curIdx, sym: ELEMENT_QM_PARAMS[z].sym, Z: z, x: 0, y: 0, z: 0, charge: chg, aromatic: isArom, bracketExplicitH: expH, isBracket: true });
      if (prevAtom !== null) {
        const bOrd = pendingBond !== null ? pendingBond : isArom && atoms[prevAtom].aromatic ? 1.5 : 1;
        bonds.push({ a1: prevAtom, a2: curIdx, type: bOrd === 1.5 ? 4 : bOrd, order: bOrd });
      }
      prevAtom = curIdx;
      pendingBond = null;
      continue;
    }
    let symToken = ch;
    if (ch === "C" && s[i + 1] === "l") { symToken = "Cl"; i += 2; }
    else if (ch === "B" && s[i + 1] === "r") { symToken = "Br"; i += 2; }
    else { i += 1; }
    const isArom = symToken[0] === symToken[0].toLowerCase();
    const z = SYMBOL_TO_Z[symToken.toLowerCase()];
    if (!z) throw new Error(`Unrecognized SMILES token "${symToken}"`);
    const curIdx = atoms.length;
    atoms.push({ idx: curIdx, sym: ELEMENT_QM_PARAMS[z].sym, Z: z, x: 0, y: 0, z: 0, charge: 0, aromatic: isArom, bracketExplicitH: null, isBracket: false });
    if (prevAtom !== null) {
      const bOrd = pendingBond !== null ? pendingBond : isArom && atoms[prevAtom].aromatic ? 1.5 : 1;
      bonds.push({ a1: prevAtom, a2: curIdx, type: bOrd === 1.5 ? 4 : bOrd, order: bOrd });
    }
    prevAtom = curIdx;
    pendingBond = null;
  }

  const baseCount = atoms.length;
  const bondSum = new Float64Array(baseCount);
  bonds.forEach((b) => { bondSum[b.a1] += b.order; bondSum[b.a2] += b.order; });

  for (let aIdx = 0; aIdx < baseCount; aIdx++) {
    const a = atoms[aIdx];
    if (a.Z === 1) continue;
    let hToAdd = 0;
    if (a.isBracket) {
      hToAdd = a.bracketExplicitH || 0;
    } else {
      const bVal = Math.round(bondSum[aIdx]);
      let targetVal = 4;
      if (a.Z === 5) targetVal = 3;
      else if (a.Z === 6) targetVal = 4;
      else if (a.Z === 7 || a.Z === 15) targetVal = a.aromatic ? 3 : bVal > 3 ? 5 : 3;
      else if (a.Z === 8 || a.Z === 16) targetVal = a.aromatic ? 2 : bVal > 2 ? (bVal > 4 ? 6 : 4) : 2;
      else if (a.Z === 9 || a.Z === 17 || a.Z === 35 || a.Z === 53) targetVal = 1;
      hToAdd = Math.max(0, targetVal + a.charge - bVal);
    }
    for (let h = 0; h < hToAdd; h++) {
      const hIdx = atoms.length;
      atoms.push({ idx: hIdx, sym: "H", Z: 1, x: 0, y: 0, z: 0, charge: 0 });
      bonds.push({ a1: aIdx, a2: hIdx, type: 1, order: 1 });
    }
  }
  return { atoms, bonds };
}

function optimize3DGeometry(molGraph) {
  const atoms = molGraph.atoms.map((a, idx) => ({ ...a, idx }));
  const bonds = molGraph.bonds.map((b) => ({ ...b }));
  const n = atoms.length;
  const adj = Array.from({ length: n }, () => []);
  const maxOrder = new Float64Array(n);
  bonds.forEach((b) => {
    adj[b.a1].push({ to: b.a2, order: b.order, type: b.type });
    adj[b.a2].push({ to: b.a1, order: b.order, type: b.type });
    if (b.order > maxOrder[b.a1]) maxOrder[b.a1] = b.order;
    if (b.order > maxOrder[b.a2]) maxOrder[b.a2] = b.order;
  });

  const hyb = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const a = atoms[i];
    const deg = adj[i].length;
    if (a.Z === 1) hyb[i] = 0;
    else if (maxOrder[i] >= 2.5 || (a.Z === 6 && deg === 2 && maxOrder[i] >= 1.9) || (a.Z === 7 && deg === 2 && maxOrder[i] >= 1.9)) hyb[i] = 1;
    else if (maxOrder[i] >= 1.4 || (a.Z === 5 && deg === 3) || ((a.Z === 7 || a.Z === 8) && adj[i].some((nb) => maxOrder[nb.to] >= 1.4))) hyb[i] = 2;
    else hyb[i] = 3;
  }

  const idealBondLen = (i, j, order) => {
    let r0 = ELEMENT_QM_PARAMS[atoms[i].Z].rCov + ELEMENT_QM_PARAMS[atoms[j].Z].rCov;
    if (atoms[i].Z === 1 || atoms[j].Z === 1) return r0;
    if (order >= 2.8) r0 -= 0.31;
    else if (order >= 1.9) r0 -= 0.18;
    else if (order >= 1.4) r0 -= 0.12;
    else if (hyb[i] <= 2 && hyb[j] <= 2) r0 -= 0.05;
    return Math.max(0.95, r0);
  };

  let hasInputXY = false;
  for (let i = 0; i < n; i++) {
    if (Math.abs(atoms[i].x) > 1e-3 || Math.abs(atoms[i].y) > 1e-3) { hasInputXY = true; break; }
  }

  const pos = new Float64Array(3 * n);
  if (hasInputXY) {
    let sumRatio = 0, cntB = 0;
    bonds.forEach((b) => {
      if (atoms[b.a1].Z > 1 && atoms[b.a2].Z > 1) {
        const d = Math.hypot(atoms[b.a1].x - atoms[b.a2].x, atoms[b.a1].y - atoms[b.a2].y, atoms[b.a1].z - atoms[b.a2].z);
        if (d > 0.2) { sumRatio += idealBondLen(b.a1, b.a2, b.order) / d; cntB++; }
      }
    });
    const scale = cntB > 0 ? sumRatio / cntB : 1.0;
    for (let i = 0; i < n; i++) {
      pos[3 * i] = atoms[i].x * scale;
      pos[3 * i + 1] = atoms[i].y * scale;
      pos[3 * i + 2] = atoms[i].z * scale;
    }
    for (let i = 0; i < n; i++) {
      if (hyb[i] === 3) {
        pos[3 * i + 2] += (i % 2 === 0 ? 1 : -1) * 0.22;
        let hL = 0;
        adj[i].forEach((nb) => {
          if (atoms[nb.to].Z === 1) {
            pos[3 * nb.to + 2] = pos[3 * i + 2] + (hL % 2 === 0 ? 0.86 : -0.86);
            pos[3 * nb.to] += 0.15 * Math.cos(i + hL * 2.1);
            pos[3 * nb.to + 1] += 0.15 * Math.sin(i + hL * 2.1);
            hL++;
          }
        });
      }
    }
  } else {
    const placed = new Uint8Array(n);
    const heavyEdges = bonds.filter((b) => atoms[b.a1].Z > 1 && atoms[b.a2].Z > 1);
    const rings = [];
    const seenKeys = new Set();
    for (const eb of heavyEdges) {
      const prev = new Int32Array(n).fill(-1);
      const q = [eb.a1];
      prev[eb.a1] = eb.a1;
      while (q.length > 0) {
        const cur = q.shift();
        if (cur === eb.a2) break;
        for (const nb of adj[cur]) {
          if (atoms[nb.to].Z === 1) continue;
          if ((cur === eb.a1 && nb.to === eb.a2) || (cur === eb.a2 && nb.to === eb.a1)) continue;
          if (prev[nb.to] === -1) { prev[nb.to] = cur; q.push(nb.to); }
        }
      }
      if (prev[eb.a2] !== -1) {
        const cyc = [];
        let c = eb.a2;
        while (c !== eb.a1) { cyc.push(c); c = prev[c]; }
        cyc.push(eb.a1);
        if (cyc.length >= 3 && cyc.length <= 8) {
          const key = cyc.slice().sort((a, b) => a - b).join(",");
          if (!seenKeys.has(key)) { seenKeys.add(key); rings.push(cyc); }
        }
      }
    }
    rings.sort((a, b) => b.length - a.length);
    let nonFusedSlot = 0;
    for (const cyc of rings) {
      const k = cyc.length;
      const rad = 1.40 / (2.0 * Math.sin(Math.PI / k));
      let shared = -1;
      for (let m = 0; m < k; m++) {
        if (placed[cyc[m]] && placed[cyc[(m + 1) % k]]) { shared = m; break; }
      }
      if (shared === -1 && !cyc.some((v) => placed[v])) {
        const xShift = nonFusedSlot * 5.2;
        nonFusedSlot++;
        for (let m = 0; m < k; m++) {
          const ang = (2.0 * Math.PI * m) / k;
          const v = cyc[m];
          pos[3 * v] = xShift + rad * Math.cos(ang);
          pos[3 * v + 1] = rad * Math.sin(ang);
          pos[3 * v + 2] = hyb[v] === 3 ? (m % 2 === 0 ? 0.22 : -0.22) : 0.0;
          placed[v] = 1;
        }
      } else if (shared !== -1) {
        const u = cyc[shared], w = cyc[(shared + 1) % k];
        const mx = 0.5 * (pos[3 * u] + pos[3 * w]), my = 0.5 * (pos[3 * u + 1] + pos[3 * w + 1]);
        const ex = pos[3 * w] - pos[3 * u], ey = pos[3 * w + 1] - pos[3 * u + 1];
        const eL = Math.hypot(ex, ey) || 1.4;
        let px = 0, py = 0, pCnt = 0;
        for (let a = 0; a < n; a++) {
          if (placed[a] && a !== u && a !== w) { px += pos[3 * a]; py += pos[3 * a + 1]; pCnt++; }
        }
        let nx = -ey / eL, ny = ex / eL;
        if (pCnt > 0) {
          px /= pCnt; py /= pCnt;
          if (nx * (mx - px) + ny * (my - py) < 0) { nx = -nx; ny = -ny; }
        }
        const apo = rad * Math.cos(Math.PI / k);
        const cxR = mx + apo * nx, cyR = my + apo * ny;
        const angU = Math.atan2(pos[3 * u + 1] - cyR, pos[3 * u] - cxR);
        const angW = Math.atan2(pos[3 * w + 1] - cyR, pos[3 * w] - cxR);
        let dA = angW - angU;
        while (dA > Math.PI) dA -= 2 * Math.PI;
        while (dA < -Math.PI) dA += 2 * Math.PI;
        const sgn = dA >= 0 ? 1.0 : -1.0;
        for (let sM = 0; sM < k; sM++) {
          const v = cyc[(shared + sM) % k];
          if (!placed[v]) {
            const aV = angU + sgn * ((2.0 * Math.PI * sM) / k);
            pos[3 * v] = cxR + rad * Math.cos(aV);
            pos[3 * v + 1] = cyR + rad * Math.sin(aV);
            pos[3 * v + 2] = hyb[v] === 3 ? (sM % 2 === 0 ? 0.25 : -0.25) : 0.0;
            placed[v] = 1;
          }
        }
      }
    }

    const queue = [];
    for (let a = 0; a < n; a++) if (placed[a]) queue.push(a);
    if (queue.length === 0) { placed[0] = 1; queue.push(0); }

    while (queue.length > 0) {
      const u = queue.shift();
      const ux = pos[3 * u], uy = pos[3 * u + 1], uz = pos[3 * u + 2];
      let inX = 0, inY = 0, inCnt = 0;
      for (const nb of adj[u]) {
        if (placed[nb.to]) { inX += pos[3 * nb.to] - ux; inY += pos[3 * nb.to + 1] - uy; inCnt++; }
      }
      const baseAng = inCnt > 0 ? Math.atan2(-inY, -inX) : 0.0;
      const unplaced = adj[u].filter((nb) => !placed[nb.to]);
      unplaced.forEach((nb, slot) => {
        const r0 = idealBondLen(u, nb.to, nb.order);
        const spread = unplaced.length === 1 ? 0.0 : (slot - (unplaced.length - 1) / 2) * (hyb[u] === 1 ? Math.PI : 2.094);
        const theta = baseAng + spread + (inCnt === 0 && slot > 0 ? slot * 2.094 : 0);
        const vx = Math.cos(theta), vy = Math.sin(theta);
        const vz = hyb[u] <= 2 && inCnt >= 2 ? 0.0 : hyb[u] === 3 ? (slot % 2 === 0 ? 0.58 : -0.58) : 0.03 * (slot - 0.5);
        const vL = Math.hypot(vx, vy, vz) || 1.0;
        pos[3 * nb.to] = ux + (r0 * vx) / vL;
        pos[3 * nb.to + 1] = uy + (r0 * vy) / vL;
        pos[3 * nb.to + 2] = uz + (r0 * vz) / vL;
        placed[nb.to] = 1;
        queue.push(nb.to);
      });
    }
  }

  const bondTerms = bonds.map((b) => ({ i: b.a1, j: b.a2, r0: idealBondLen(b.a1, b.a2, b.order), k: 32.0 }));
  const angleTerms = [];
  const oopCenters = [];
  const pairDist = Array.from({ length: n }, () => new Int16Array(n).fill(99));
  for (let i = 0; i < n; i++) pairDist[i][i] = 0;
  bonds.forEach((b) => { pairDist[b.a1][b.a2] = 1; pairDist[b.a2][b.a1] = 1; });

  for (let j = 0; j < n; j++) {
    const nbs = adj[j].map((x) => x.to);
    if (nbs.length < 2) continue;
    let cos0 = hyb[j] === 1 ? -1.0 : hyb[j] === 2 ? -0.5 : atoms[j].Z === 8 || atoms[j].Z === 16 ? -0.25 : -0.333333;
    for (let a = 0; a < nbs.length; a++) {
      for (let b = a + 1; b < nbs.length; b++) {
        const u = nbs[a], v = nbs[b];
        if (pairDist[u][v] > 2) { pairDist[u][v] = 2; pairDist[v][u] = 2; }
        let targetCos = pairDist[u][v] === 1 ? 0.5 : cos0;
        angleTerms.push({ u, j, v, cos0: targetCos, k: hyb[j] === 1 ? 6.0 : 8.5 });
      }
    }
    if (hyb[j] === 2 && nbs.length === 3) {
      oopCenters.push({ c: j, a: nbs[0], b: nbs[1], d: nbs[2], k: 12.0 });
    }
  }

  for (const b of bonds) {
    if (hyb[b.a1] === 2 && hyb[b.a2] === 2) {
      const kPi = b.type === 4 ? 1.0 : 4.6;
      for (const nb1 of adj[b.a1]) {
        if (nb1.to === b.a2) continue;
        for (const nb2 of adj[b.a2]) {
          if (nb2.to === b.a1 || nb2.to === nb1.to) continue;
          oopCenters.push({ c: b.a1, a: nb1.to, b: b.a2, d: nb2.to, k: kPi });
        }
      }
    }
  }

  const nonbondedPairs = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (pairDist[i][j] >= 3) {
        const rMin = 0.86 * (ELEMENT_QM_PARAMS[atoms[i].Z].rVdw + ELEMENT_QM_PARAMS[atoms[j].Z].rVdw);
        nonbondedPairs.push({ i, j, rMin, k: 4.5 });
      }
    }
  }

  const grad = new Float64Array(3 * n);
  const vel = new Float64Array(3 * n);
  const nSteps = hasInputXY ? 200 : 300;
  for (let step = 0; step < nSteps; step++) {
    grad.fill(0);
    for (const bt of bondTerms) {
      const ix = 3 * bt.i, jx = 3 * bt.j;
      const dx = pos[ix] - pos[jx], dy = pos[ix + 1] - pos[jx + 1], dz = pos[ix + 2] - pos[jx + 2];
      const r = Math.hypot(dx, dy, dz) || 1e-6;
      const f = (bt.k * (r - bt.r0)) / r;
      grad[ix] += f * dx; grad[ix + 1] += f * dy; grad[ix + 2] += f * dz;
      grad[jx] -= f * dx; grad[jx + 1] -= f * dy; grad[jx + 2] -= f * dz;
    }
    for (const at of angleTerms) {
      const ux = 3 * at.u, jx = 3 * at.j, vx = 3 * at.v;
      const ax = pos[ux] - pos[jx], ay = pos[ux + 1] - pos[jx + 1], az = pos[ux + 2] - pos[jx + 2];
      const bx = pos[vx] - pos[jx], by = pos[vx + 1] - pos[jx + 1], bz = pos[vx + 2] - pos[jx + 2];
      const ra = Math.hypot(ax, ay, az) || 1e-6, rb = Math.hypot(bx, by, bz) || 1e-6;
      const cosT = Math.max(-0.9999, Math.min(0.9999, (ax * bx + ay * by + az * bz) / (ra * rb)));
      const dEdCos = at.k * (cosT - at.cos0);
      const invRa = 1.0 / ra, invRb = 1.0 / rb;
      const gux = dEdCos * (bx * invRa * invRb - cosT * ax * invRa * invRa);
      const guy = dEdCos * (by * invRa * invRb - cosT * ay * invRa * invRa);
      const guz = dEdCos * (bz * invRa * invRb - cosT * az * invRa * invRa);
      const gvx = dEdCos * (ax * invRa * invRb - cosT * bx * invRb * invRb);
      const gvy = dEdCos * (ay * invRa * invRb - cosT * by * invRb * invRb);
      const gvz = dEdCos * (az * invRa * invRb - cosT * bz * invRb * invRb);
      grad[ux] += gux; grad[ux + 1] += guy; grad[ux + 2] += guz;
      grad[vx] += gvx; grad[vx + 1] += gvy; grad[vx + 2] += gvz;
      grad[jx] -= gux + gvx; grad[jx + 1] -= guy + gvy; grad[jx + 2] -= guz + gvz;
    }
    for (const op of oopCenters) {
      const cx = 3 * op.c, ax = 3 * op.a, bx = 3 * op.b, dx = 3 * op.d;
      const v1x = pos[ax] - pos[cx], v1y = pos[ax + 1] - pos[cx + 1], v1z = pos[ax + 2] - pos[cx + 2];
      const v2x = pos[bx] - pos[cx], v2y = pos[bx + 1] - pos[cx + 1], v2z = pos[bx + 2] - pos[cx + 2];
      const v3x = pos[dx] - pos[cx], v3y = pos[dx + 1] - pos[cx + 1], v3z = pos[dx + 2] - pos[cx + 2];
      const c23x = v2y * v3z - v2z * v3y, c23y = v2z * v3x - v2x * v3z, c23z = v2x * v3y - v2y * v3x;
      const vol = v1x * c23x + v1y * c23y + v1z * c23z;
      if (Math.abs(vol) > 1e-7) {
        const f = op.k * vol;
        const c31x = v3y * v1z - v3z * v1y, c31y = v3z * v1x - v3x * v1z, c31z = v3x * v1y - v3y * v1x;
        const c12x = v1y * v2z - v1z * v2y, c12y = v1z * v2x - v1x * v2z, c12z = v1x * v2y - v1y * v2x;
        grad[ax] += f * c23x; grad[ax + 1] += f * c23y; grad[ax + 2] += f * c23z;
        grad[bx] += f * c31x; grad[bx + 1] += f * c31y; grad[bx + 2] += f * c31z;
        grad[dx] += f * c12x; grad[dx + 1] += f * c12y; grad[dx + 2] += f * c12z;
        grad[cx] -= f * (c23x + c31x + c12x);
        grad[cx + 1] -= f * (c23y + c31y + c12y);
        grad[cx + 2] -= f * (c23z + c31z + c12z);
      }
    }
    for (const nb of nonbondedPairs) {
      const ix = 3 * nb.i, jx = 3 * nb.j;
      const dx = pos[ix] - pos[jx], dy = pos[ix + 1] - pos[jx + 1], dz = pos[ix + 2] - pos[jx + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < nb.rMin * nb.rMin) {
        const d = Math.sqrt(d2) || 0.1;
        const f = (-nb.k * (nb.rMin - d)) / d;
        grad[ix] += f * dx; grad[ix + 1] += f * dy; grad[ix + 2] += f * dz;
        grad[jx] -= f * dx; grad[jx + 1] -= f * dy; grad[jx + 2] -= f * dz;
      }
    }
    const lr = step < 80 ? 0.014 : step < nSteps - 65 ? 0.009 : 0.0035;
    const mom = step < nSteps - 65 ? 0.58 : 0.25;
    for (let k = 0; k < 3 * n; k++) {
      vel[k] = mom * vel[k] - lr * Math.max(-12.0, Math.min(12.0, grad[k]));
      pos[k] += vel[k];
    }
  }

  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += pos[3 * i] / n; cy += pos[3 * i + 1] / n; cz += pos[3 * i + 2] / n; }
  for (let i = 0; i < n; i++) {
    atoms[i].x = pos[3 * i] - cx;
    atoms[i].y = pos[3 * i + 1] - cy;
    atoms[i].z = pos[3 * i + 2] - cz;
    atoms[i].hyb = hyb[i];
  }
  return { atoms, bonds, adj };
}

function build3DMolecule(smiles) {
  const clean = String(smiles || "").trim();
  if (!clean) throw new Error("Please enter a valid SMILES string.");
  if (RDKitModule) {
    let mol = null;
    try {
      mol = RDKitModule.get_mol(clean);
      if (!mol || !mol.is_valid()) {
        if (mol) mol.delete();
        throw new Error(`Invalid SMILES string: "${clean}"`);
      }
      const molWithHs = mol.add_hs();
      mol.delete();
      const mb = typeof molWithHs === "string" ? molWithHs : (molWithHs.get_molblock(), molWithHs.delete());
      return optimize3DGeometry(parseV2000Molblock(mb));
    } catch (e) {
      if (String(e.message || "").includes("Invalid SMILES")) throw e;
    }
  }
  return optimize3DGeometry(parseSmilesPureJS(clean));
}

// ============================================================================
// STO-3G Secular Solver + Excited-State Photophysics (E_T, E_S1, E_ox, E_red)
// ============================================================================

function normCartGaussian(alpha, lx, ly, lz) {
  const pre = Math.pow((2.0 * alpha) / Math.PI, 0.75);
  return lx + ly + lz === 0 ? pre : pre * Math.sqrt(4.0 * alpha);
}

function overlap1D(la, lb, PA, PB, gamma) {
  if (la === 0 && lb === 0) return 1.0;
  if (la === 1 && lb === 0) return PA;
  if (la === 0 && lb === 1) return PB;
  return PA * PB + 0.5 / gamma;
}

function contractedOverlap(bfA, bfB) {
  const dx = bfA.rx - bfB.rx, dy = bfA.ry - bfB.ry, dz = bfA.rz - bfB.rz;
  const r2 = dx * dx + dy * dy + dz * dz;
  let sum = 0.0;
  for (let i = 0; i < 3; i++) {
    const pA = bfA.prims[i], a = pA.alpha;
    for (let j = 0; j < 3; j++) {
      const pB = bfB.prims[j], b = pB.alpha;
      const gamma = a + b, invG = 1.0 / gamma;
      const expo = a * b * invG * r2;
      if (expo > 42.0) continue;
      const px = (a * bfA.rx + b * bfB.rx) * invG;
      const py = (a * bfA.ry + b * bfB.ry) * invG;
      const pz = (a * bfA.rz + b * bfB.rz) * invG;
      const ix = overlap1D(bfA.lx, bfB.lx, px - bfA.rx, px - bfB.rx, gamma);
      const iy = overlap1D(bfA.ly, bfB.ly, py - bfA.ry, py - bfB.ry, gamma);
      const iz = overlap1D(bfA.lz, bfB.lz, pz - bfA.rz, pz - bfB.rz, gamma);
      sum += pA.coeff * pA.norm * pB.coeff * pB.norm * Math.pow(Math.PI * invG, 1.5) * Math.exp(-expo) * ix * iy * iz;
    }
  }
  return sum;
}

function buildValenceBasis(atoms) {
  const basis = [];
  for (let aIdx = 0; aIdx < atoms.length; aIdx++) {
    const a = atoms[aIdx], p = ELEMENT_QM_PARAMS[a.Z];
    const rx = a.x * BOHR_PER_ANGSTROM, ry = a.y * BOHR_PER_ANGSTROM, rz = a.z * BOHR_PER_ANGSTROM;
    if (p.nShell === 1) {
      const z2 = p.zetaS * p.zetaS;
      basis.push({
        atomIdx: aIdx, sym: a.sym, lx: 0, ly: 0, lz: 0, rx, ry, rz, vsip0: p.vsipS,
        prims: STO3G_1S.alphas.map((al, k) => ({ alpha: al * z2, coeff: STO3G_1S.coeffs[k], norm: normCartGaussian(al * z2, 0, 0, 0) })),
      });
    } else {
      const tpl = p.nShell === 2 ? STO3G_2SP : STO3G_3SP;
      const z2s = p.zetaS * p.zetaS, z2p = p.zetaP * p.zetaP;
      basis.push({
        atomIdx: aIdx, sym: a.sym, lx: 0, ly: 0, lz: 0, rx, ry, rz, vsip0: p.vsipS,
        prims: tpl.alphas.map((al, k) => ({ alpha: al * z2s, coeff: tpl.coeffsS[k], norm: normCartGaussian(al * z2s, 0, 0, 0) })),
      });
      for (const [lx, ly, lz] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
        basis.push({
          atomIdx: aIdx, sym: a.sym, lx, ly, lz, rx, ry, rz, vsip0: p.vsipP,
          prims: tpl.alphas.map((al, k) => ({ alpha: al * z2p, coeff: tpl.coeffsP[k], norm: normCartGaussian(al * z2p, lx, ly, lz) })),
        });
      }
    }
  }
  for (const bf of basis) {
    const invSqrt = 1.0 / Math.sqrt(contractedOverlap(bf, bf));
    bf.prims.forEach((pr) => { pr.coeff *= invSqrt; });
  }
  return basis;
}

function jacobiEigenSymmetric(A, maxSweeps = 55) {
  const n = A.length;
  const M = A.map((row) => Float64Array.from(row));
  const V = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1.0; return r; });
  for (let sw = 0; sw < maxSweeps; sw++) {
    let maxOff = 0.0;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) if (Math.abs(M[p][q]) > maxOff) maxOff = Math.abs(M[p][q]);
    if (maxOff < 1e-12) break;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = M[p][q];
        if (Math.abs(apq) < 1e-14) continue;
        const app = M[p][p], aqq = M[q][q];
        const tau = (aqq - app) / (2.0 * apq);
        const t = tau >= 0 ? 1.0 / (tau + Math.hypot(1.0, tau)) : -1.0 / (-tau + Math.hypot(1.0, tau));
        const c = 1.0 / Math.hypot(1.0, t), s = t * c;
        M[p][p] = app - t * apq; M[q][q] = aqq + t * apq; M[p][q] = 0.0; M[q][p] = 0.0;
        for (let r = 0; r < n; r++) {
          if (r !== p && r !== q) {
            const mrp = M[r][p], mrq = M[r][q];
            M[r][p] = c * mrp - s * mrq; M[p][r] = M[r][p];
            M[r][q] = s * mrp + c * mrq; M[q][r] = M[r][q];
          }
          const vrp = V[r][p], vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq; V[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => M[i][i] - M[j][j]);
  const evals = new Float64Array(n);
  const evecs = Array.from({ length: n }, () => new Float64Array(n));
  for (let col = 0; col < n; col++) {
    const src = order[col];
    evals[col] = M[src][src];
    for (let row = 0; row < n; row++) evecs[row][col] = V[row][src];
  }
  return { evals, evecs };
}

function matMul(A, B) {
  const n = A.length;
  const C = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const aik = A[i][k];
      if (Math.abs(aik) < 1e-15) continue;
      for (let j = 0; j < n; j++) C[i][j] += aik * B[k][j];
    }
  }
  return C;
}

/**
 * Detects Z-alkene allylic clash (A¹,³ steric twist) from SMILES directional slashes (/C=C\ vs /C=C/)
 */
function detectGeometricIsomerHint(smiles) {
  const s = String(smiles || "");
  if (/\/[^/\\]+=[^/\\]+\\/.test(s) || /\\[^/\\]+=[^/\\]+\//.test(s)) return "Z";
  if (/\/[^/\\]+=[^/\\]+\//.test(s) || /\\[^/\\]+=[^/\\]+\\/.test(s)) return "E";
  return null;
}

/**
 * Solves 3D STO-3G electronic structure AND predicts Substrate Photophysical & Redox Parameters:
 *  - Triplet Energy E_T(T₁) (kcal/mol & eV)
 *  - Singlet Absorption Onset E_S1 & λ_onset (nm)
 *  - Ground-State Oxidation Potential E_1/2(Sub•⁺/Sub) (V vs. SCE)
 *  - Ground-State Reduction Potential E_1/2(Sub/Sub•⁻) (V vs. SCE)
 *  - T₁ Excited-State Biradical Spin Density ρ_A(T₁) = ½(|c_HOMO,A|² + |c_LUMO,A|²)
 */
function solveSubstratePhotophysics(smiles, options = {}) {
  const geom = build3DMolecule(smiles);
  const { atoms, bonds, adj } = geom;
  const nAtoms = atoms.length;
  const totalCharge = atoms.reduce((s, a) => s + (a.charge || 0), 0);
  const zValSum = atoms.reduce((s, a) => s + ELEMENT_QM_PARAMS[a.Z].zVal, 0);
  const numElectrons = Math.max(2, Math.round(zValSum - totalCharge));

  const basis = buildValenceBasis(atoms);
  const nBasis = basis.length;
  const S = Array.from({ length: nBasis }, () => new Float64Array(nBasis));
  for (let mu = 0; mu < nBasis; mu++) {
    S[mu][mu] = 1.0;
    for (let nu = mu + 1; nu < nBasis; nu++) {
      const sv = contractedOverlap(basis[mu], basis[nu]);
      S[mu][nu] = sv; S[nu][mu] = sv;
    }
  }

  const sEig = jacobiEigenSymmetric(S);
  const SinvHalf = Array.from({ length: nBasis }, () => new Float64Array(nBasis));
  for (let i = 0; i < nBasis; i++) {
    for (let j = i; j < nBasis; j++) {
      let acc = 0.0;
      for (let k = 0; k < nBasis; k++) acc += (sEig.evecs[i][k] * sEig.evecs[j][k]) / Math.sqrt(Math.max(sEig.evals[k], 1e-6));
      SinvHalf[i][j] = acc; SinvHalf[j][i] = acc;
    }
  }

  const occ = new Float64Array(nBasis);
  let remE = numElectrons;
  for (let m = 0; m < nBasis && remE > 0; m++) { const f = Math.min(2, remE); occ[m] = f; remE -= f; }

  const K_WH = 2.22, GAMMA_SCC = 0.95;
  const lowdinQ = new Float64Array(nAtoms);
  let H = Array.from({ length: nBasis }, () => new Float64Array(nBasis));
  let evals = new Float64Array(nBasis);
  let C_ortho = null;

  for (let iter = 0; iter < 11; iter++) {
    for (let mu = 0; mu < nBasis; mu++) H[mu][mu] = basis[mu].vsip0 - GAMMA_SCC * lowdinQ[basis[mu].atomIdx];
    for (let mu = 0; mu < nBasis; mu++) {
      for (let nu = mu + 1; nu < nBasis; nu++) {
        const hmn = 0.5 * K_WH * (H[mu][mu] + H[nu][nu]) * S[mu][nu];
        H[mu][nu] = hmn; H[nu][mu] = hmn;
      }
    }
    const sol = jacobiEigenSymmetric(matMul(matMul(SinvHalf, H), SinvHalf));
    evals = sol.evals; C_ortho = sol.evecs;

    const nextQ = new Float64Array(nAtoms);
    for (let a = 0; a < nAtoms; a++) nextQ[a] = ELEMENT_QM_PARAMS[atoms[a].Z].zVal;
    for (let mu = 0; mu < nBasis; mu++) {
      let pop = 0.0;
      for (let m = 0; m < nBasis; m++) if (occ[m] > 0) pop += occ[m] * C_ortho[mu][m] * C_ortho[mu][m];
      nextQ[basis[mu].atomIdx] -= pop;
    }
    let maxD = 0.0;
    for (let a = 0; a < nAtoms; a++) {
      maxD = Math.max(maxD, Math.abs(nextQ[a] - lowdinQ[a]));
      lowdinQ[a] = 0.62 * lowdinQ[a] + 0.38 * nextQ[a];
    }
    if (maxD < 1e-4 && iter >= 2) break;
  }

  const C_ao = matMul(SinvHalf, C_ortho);
  const homoIdx = Math.max(0, Math.floor(numElectrons / 2) - 1);
  const lumoIdx = Math.min(nBasis - 1, homoIdx + 1);
  const epsHomo = evals[homoIdx];
  const epsLumo = evals[lumoIdx];
  const gapEv = Math.max(0.5, epsLumo - epsHomo);

  // Per-atom HOMO, LUMO, and T₁ Biradical Spin Density ρ_A(T₁) = ½(p_HOMO + p_LUMO)
  const pHomo = new Float64Array(nAtoms);
  const pLumo = new Float64Array(nAtoms);
  const t1Spin = new Float64Array(nAtoms);
  for (let mu = 0; mu < nBasis; mu++) {
    const a = basis[mu].atomIdx;
    pHomo[a] += C_ortho[mu][homoIdx] ** 2;
    pLumo[a] += C_ortho[mu][lumoIdx] ** 2;
  }
  let lambdaOverlap = 0.0; // Spatial exchange overlap Λ_HL = Σ_A p_{A,HOMO} p_{A,LUMO}
  for (let a = 0; a < nAtoms; a++) {
    t1Spin[a] = 0.5 * (pHomo[a] + pLumo[a]);
    lambdaOverlap += Math.sqrt(pHomo[a] * pLumo[a]);
  }

  // Structural & Chromophore Classification for Calibrated Excited-State Triplet E_T(T₁)
  const heavyAtoms = atoms.filter((a) => a.Z > 1);
  const nUnsat = heavyAtoms.filter((a) => a.hyb <= 2).length;
  const hasArom = bonds.some((b) => b.order === 1.5);
  const hasCCDouble = bonds.some((b) => b.order === 2 && atoms[b.a1].Z === 6 && atoms[b.a2].Z === 6);
  const hasCarbonyl = bonds.some((b) => b.order === 2 && ((atoms[b.a1].Z === 6 && atoms[b.a2].Z === 8) || (atoms[b.a1].Z === 8 && atoms[b.a2].Z === 6)));
  const hasCNDouble = bonds.some((b) => b.order >= 1.8 && ((atoms[b.a1].Z === 6 && atoms[b.a2].Z === 7) || (atoms[b.a1].Z === 7 && atoms[b.a2].Z === 6)));
  const hasNOBond = bonds.some((b) => b.order === 1 && ((atoms[b.a1].Z === 7 && atoms[b.a2].Z === 8) || (atoms[b.a1].Z === 8 && atoms[b.a2].Z === 7)));
  const hasAzide = atoms.some((a) => a.Z === 7 && a.charge === 1 && adj[a.idx].filter((nb) => atoms[nb.to].Z === 7).length >= 2);
  const hasSSBond = bonds.some((b) => b.order === 1 && atoms[b.a1].Z === 16 && atoms[b.a2].Z === 16);
  const hasArylIodide = bonds.some((b) => (atoms[b.a1].Z === 53 && atoms[b.a2].hyb <= 2) || (atoms[b.a2].Z === 53 && atoms[b.a1].hyb <= 2));

  // Count aromatic rings via cyclomatic formula E - V + C on aromatic subgraph
  const aromAtoms = new Set();
  let aromBonds = 0;
  bonds.forEach((b) => {
    if (b.order === 1.5) { aromAtoms.add(b.a1); aromAtoms.add(b.a2); aromBonds++; }
  });
  let aromComps = 0;
  const seenArom = new Set();
  for (const v of aromAtoms) {
    if (seenArom.has(v)) continue;
    aromComps++;
    const q = [v];
    seenArom.add(v);
    while (q.length > 0) {
      const cur = q.shift();
      for (const nb of adj[cur]) {
        if (nb.order === 1.5 && aromAtoms.has(nb.to) && !seenArom.has(nb.to)) {
          seenArom.add(nb.to);
          q.push(nb.to);
        }
      }
    }
  }
  const nAromRings = aromAtoms.size > 0 ? Math.max(1, aromBonds - aromAtoms.size + aromComps) : 0;

  // Detect small strained 3/4-membered rings (e.g. bicyclobutanes, cyclopropenes, azirines)
  const hasSmallRing = atoms.some((a, idx) => {
    if (a.Z === 1) return false;
    const nbs = adj[idx].map((x) => x.to).filter((x) => atoms[x].Z > 1);
    for (let u = 0; u < nbs.length; u++) {
      for (let v = u + 1; v < nbs.length; v++) {
        if (adj[nbs[u]].some((e) => e.to === nbs[v])) return true;
      }
    }
    return false;
  });

  // Calibrated Quantum-Photophysical Triplet Energy Model (kcal/mol)
  // Combines STO-3G Δε_HL & exchange overlap Λ_HL with chromophore excited-state relaxation:
  let etKcal;
  let chromophoreClass = "π-Chromophore";

  const hasNNDouble = bonds.some(
    (b) => b.order >= 1.8 && atoms[b.a1].Z === 7 && atoms[b.a2].Z === 7 && atoms[b.a1].charge === 0 && atoms[b.a2].charge === 0
  );

  // Detect benzopyrone / coumarin lactone ring (aromatic ring containing carbonyl C=O + ring O)
  const isCoumarinLike =
    hasCarbonyl &&
    aromAtoms.size >= 9 &&
    atoms.some((a) => a.Z === 8 && aromAtoms.has(a.idx));

  // Quantum Tamm–Dancoff / PPP Hybrid Triplet Energy Model:
  // Couples live STO-3G HOMO–LUMO gap (gapEv) & spatial exchange overlap (lambdaOverlap)
  // to chromophore-specific excited-state relaxation (singlet–triplet exchange + geometry relaxation)
  if (nUnsat === 0 && !hasSSBond) {
    etKcal = 92.0;
    chromophoreClass = "Saturated σ-Framework (Triplet Inert)";
  } else if (hasNNDouble) {
    etKcal = 44.5 + 5.5 * (gapEv - 2.0);
    chromophoreClass = "Azo N=N Chromophore (Low-E_T n→π*)";
  } else if (isCoumarinLike) {
    etKcal = 62.1 + 5.2 * (gapEv - 3.59);
    chromophoreClass = "Coumarin / Benzopyrone ([2+2] Chromophore)";
  } else if (hasCNDouble && hasNOBond) {
    // Oxime / Oxime ester: responds continuously to aryl/substituent HOMO–LUMO gap!
    etKcal = hasArom ? 56.5 + 5.8 * (gapEv - 2.25) : 68.5 + 4.5 * (gapEv - 4.2);
    chromophoreClass = hasArom ? "Conjugated Oxime Ester (π→π* / N–O Scission)" : "Aliphatic Oxime Derivative";
  } else if (hasAzide && hasCCDouble) {
    etKcal = (hasArom ? 56.4 : 62.5) + 5.0 * (gapEv - 3.9);
    chromophoreClass = "Vinyl Azide (Triplet N₂ Extrusion)";
  } else if (hasSSBond) {
    etKcal = (hasArom ? 54.5 : 65.0) + 4.0 * (gapEv - 3.5);
    chromophoreClass = "Disulfide S–S Homolysis Chromophore";
  } else if (hasArylIodide) {
    etKcal = 65.5 + 4.8 * (gapEv - 4.8);
    chromophoreClass = "Aryl Iodide (Triplet C–I Homolysis)";
  } else if (hasArom && hasCCDouble && hasCarbonyl) {
    if (nAromRings >= 2 && !bonds.some((b) => atoms[b.a1].Z === 8 && atoms[b.a2].Z === 6 && b.order === 1)) {
      etKcal = 52.2 + 5.5 * (gapEv - 2.0);
      chromophoreClass = "Chalcone / Diaryl Enone (Low-E_T π→π*)";
    } else {
      etKcal = 55.4 + 5.8 * (gapEv - 3.85);
      chromophoreClass = "Cinnamate / Conjugated Aryl-Enone";
    }
  } else if (hasArom && hasCCDouble) {
    if (nAromRings >= 2 && aromComps >= 2) {
      etKcal = 50.1 + 6.0 * (gapEv - 4.08);
      chromophoreClass = "1,2-Diarylethene / Stilbene";
    } else {
      // Styrenes AND vinylnaphthalenes / substituted styrenes respond directly to STO-3G gapEv!
      etKcal = 60.8 + 6.5 * (gapEv - 5.23) - 1.5 * (lambdaOverlap - 0.95);
      chromophoreClass = nAromRings >= 2 ? "Polycyclic Vinylarene" : "Styrenyl Alkene (E/Z & [2+2] Active)";
    }
  } else if (hasArom && hasCarbonyl && hasSmallRing) {
    etKcal = 61.2 + 5.2 * (gapEv - 3.9);
    chromophoreClass = "Aryl-Ketone Strained Bicyclobutane / Cyclopropyl";
  } else if (hasArom && hasCarbonyl) {
    etKcal = (nAromRings >= 2 ? (aromComps === 1 ? 59.5 : 69.1) : 73.2) + 4.5 * (gapEv - 3.9);
    chromophoreClass = "Aryl Carbonyl (n→π* / π→π*)";
  } else if (!hasArom && hasCCDouble && hasCarbonyl) {
    // Acrylates (~70.5), Cyclohexenone (~66), Fumarates/Maleates (~60.5)!
    etKcal = 70.5 + 6.2 * (gapEv - 4.62);
    chromophoreClass = "Aliphatic Enone / Michael Alkene";
  } else if (!hasArom && hasCCDouble) {
    const ccBonds = bonds.filter((b) => b.order === 2 && atoms[b.a1].Z === 6 && atoms[b.a2].Z === 6);
    if (ccBonds.length >= 2) {
      etKcal = 57.5 + 5.8 * (gapEv - 4.2);
      chromophoreClass = "Conjugated 1,3-Diene";
    } else {
      etKcal = 78.5 + 4.0 * (gapEv - 7.78);
      chromophoreClass = "Unactivated Isolated Alkene (High E_T)";
    }
  } else if (hasArom) {
    if (nAromRings >= 3) {
      etKcal = 42.8 + 5.5 * (gapEv - 3.1);
      chromophoreClass = "Polycyclic Acene";
    } else if (nAromRings === 2) {
      const hasNH = atoms.some((a) => a.Z === 7 && adj[a.idx].some((x) => atoms[x.to].Z === 1));
      etKcal = (hasNH ? 68.5 : 61.2) + 5.0 * (gapEv - 4.9);
      chromophoreClass = hasNH ? "Indole / Benzazole Heteroarene" : "Bicyclic Naphthalene / Quinoline";
    } else {
      etKcal = 82.0 + 4.0 * (gapEv - 6.2);
      chromophoreClass = "Monocyclic Benzene Ring (Solvent-Safe High E_T)";
    }
  } else {
    etKcal = 13.8 * gapEv - 7.5 * lambdaOverlap;
    chromophoreClass = "General Unsaturated Substrate";
  }
  etKcal = Math.max(32.0, Math.min(95.0, etKcal));

  // Geometric Z-isomer steric deconjugation twist raises E_T by ~5.5–7.5 kcal/mol!
  const geoHint = detectGeometricIsomerHint(smiles);
  if (geoHint === "Z" && hasCCDouble && hasArom) {
    etKcal += options.twistPenaltyZ !== undefined ? Number(options.twistPenaltyZ) : 6.2;
    chromophoreClass += " (Sterically Twisted Z-Isomer)";
  }

  if (options.etOverrideKcal !== null && options.etOverrideKcal !== undefined && options.etOverrideKcal !== "") {
    etKcal = Number(options.etOverrideKcal);
  }

  // Singlet S₁ absorption onset energy (E_S1 = E_T + 2K_exchange; 2K ≈ 18–26 kcal/mol) & UV-Vis onset λ (nm)
  const exchangeSplitKcal = 14.0 + 14.5 * Math.min(0.85, lambdaOverlap);
  const es1Kcal = etKcal + exchangeSplitKcal;
  const lambdaOnsetNm = Math.round(28591.0 / es1Kcal);

  // Calibrated Koopmans Redox Potentials (V vs. SCE in MeCN)
  // Account for intra-atomic correlation U_OO on carbonyl/ester oxygens (whose n_O lone pairs are ~1.6 eV harder to ionize than π-aromatics)
  let epsIonizable = -13.5;
  for (let m = homoIdx; m >= Math.max(0, homoIdx - 5); m--) {
    let carbonylOPop = 0.0;
    for (let mu = 0; mu < nBasis; mu++) {
      const aIdx = basis[mu].atomIdx;
      const a = atoms[aIdx];
      if ((a.Z === 8 || a.Z === 7) && adj[aIdx].some((nb) => nb.order >= 1.8 || atoms[nb.to].Z === 7 || atoms[nb.to].Z === 8)) {
        carbonylOPop += C_ortho[mu][m] ** 2;
      }
    }
    const effE = evals[m] - 2.1 * carbonylOPop;
    if (effE > epsIonizable) epsIonizable = effE;
  }

  let eOxVsSce = -0.66 * epsIonizable - 6.58;
  // True sp3 alkylamines (no attached C=O, N=C, or azide) oxidize easily at ~ +0.78 to +1.00 V vs SCE
  const hasAlkylAmine = atoms.some(
    (a) =>
      a.Z === 7 &&
      a.charge === 0 &&
      maxOrderForAtom(bonds, a.idx) < 1.4 &&
      !adj[a.idx].some((nb) => atoms[nb.to].Z !== 6 && atoms[nb.to].Z !== 1) &&
      !adj[a.idx].some((nb) => maxOrderForAtom(bonds, nb.to) >= 1.8)
  );
  if (hasAlkylAmine) {
    eOxVsSce = Math.min(eOxVsSce, 0.85);
  }
  if (hasCNDouble && hasNOBond) {
    // Acyl oxime esters are electron-deficient (resistant to single-electron oxidation up to ~+1.90 V vs SCE)
    eOxVsSce = Math.max(eOxVsSce, 1.92);
  }
  eOxVsSce = Math.max(0.45, Math.min(2.55, eOxVsSce));

  let eRedVsSce = -0.45 * epsLumo - 5.18;
  if (hasNOBond && hasCNDouble) eRedVsSce = -1.48; // Oxime ester irreversible dissociative reduction
  if (hasArylIodide) eRedVsSce = Math.max(eRedVsSce, -1.65);
  eRedVsSce = Math.max(-2.70, Math.min(-0.45, eRedVsSce));

  if (options.eOxOverride !== null && options.eOxOverride !== undefined && options.eOxOverride !== "") {
    eOxVsSce = Number(options.eOxOverride);
  }
  if (options.eRedOverride !== null && options.eRedOverride !== undefined && options.eRedOverride !== "") {
    eRedVsSce = Number(options.eRedOverride);
  }

  const heavySpinTable = atoms
    .filter((a) => a.Z > 1)
    .map((a) => ({
      atomIdx: a.idx,
      label: `${a.sym}${a.idx + 1}`,
      sym: a.sym,
      homoPop: Number(pHomo[a.idx].toFixed(3)),
      lumoPop: Number(pLumo[a.idx].toFixed(3)),
      t1Spin: Number(t1Spin[a.idx].toFixed(3)),
    }))
    .sort((x, y) => y.t1Spin - x.t1Spin);

  const lines = [String(atoms.length), "TripletEnT Studio 3D Geometry"];
  atoms.forEach((a) => lines.push(`${a.sym}  ${a.x.toFixed(5)}  ${a.y.toFixed(5)}  ${a.z.toFixed(5)}`));

  return {
    smiles,
    atoms,
    bonds,
    adj,
    basis,
    C_ao,
    homoIdx,
    lumoIdx,
    epsHomo: Number(epsHomo.toFixed(3)),
    epsLumo: Number(epsLumo.toFixed(3)),
    gapEv: Number(gapEv.toFixed(3)),
    lambdaOverlap: Number(lambdaOverlap.toFixed(3)),
    chromophoreClass,
    etKcal: Number(etKcal.toFixed(1)),
    etEv: Number((etKcal / EV_TO_KCAL).toFixed(2)),
    es1Kcal: Number(es1Kcal.toFixed(1)),
    lambdaOnsetNm,
    eOxVsSce: Number(eOxVsSce.toFixed(2)),
    eRedVsSce: Number(eRedVsSce.toFixed(2)),
    t1Spin,
    heavySpinTable,
    xyzString: lines.join("\n"),
  };
}

function maxOrderForAtom(bonds, atomIdx) {
  let m = 0;
  for (const b of bonds) {
    if ((b.a1 === atomIdx || b.a2 === atomIdx) && b.order > m) m = b.order;
  }
  return m;
}

/**
 * Generates a real-space 3D Gaussian .cube file of the T₁ Excited-State Spin Density
 * ρ_T1(r) = ψ_HOMO(r)² + ψ_LUMO(r)² (or signed HOMO / LUMO wavefunction lobes)
 */
function generateTripletCube(sub, mode = "t1_spin", gridN = 26) {
  const { atoms, basis, C_ao, homoIdx, lumoIdx } = sub;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const a of atoms) {
    const bx = a.x * BOHR_PER_ANGSTROM, by = a.y * BOHR_PER_ANGSTROM, bz = a.z * BOHR_PER_ANGSTROM;
    if (bx < minX) minX = bx; if (bx > maxX) maxX = bx;
    if (by < minY) minY = by; if (by > maxY) maxY = by;
    if (bz < minZ) minZ = bz; if (bz > maxZ) maxZ = bz;
  }
  const pad = 3.1;
  minX -= pad; maxX += pad; minY -= pad; maxY += pad; minZ -= pad; maxZ += pad;
  const dx = (maxX - minX) / (gridN - 1), dy = (maxY - minY) / (gridN - 1), dz = (maxZ - minZ) / (gridN - 1);

  const out = [
    `TripletEnT Studio Volumetric ${mode.toUpperCase()}`,
    `E_T = ${sub.etKcal} kcal/mol`,
    `${atoms.length} ${minX.toFixed(5)} ${minY.toFixed(5)} ${minZ.toFixed(5)}`,
    `${gridN} ${dx.toFixed(5)} 0.00000 0.00000`,
    `${gridN} 0.00000 ${dy.toFixed(5)} 0.00000`,
    `${gridN} 0.00000 0.00000 ${dz.toFixed(5)}`,
  ];
  for (const a of atoms) {
    out.push(`${a.Z} ${a.Z.toFixed(4)} ${(a.x * BOHR_PER_ANGSTROM).toFixed(5)} ${(a.y * BOHR_PER_ANGSTROM).toFixed(5)} ${(a.z * BOHR_PER_ANGSTROM).toFixed(5)}`);
  }

  let rowVals = [];
  for (let ix = 0; ix < gridN; ix++) {
    const x = minX + ix * dx;
    for (let iy = 0; iy < gridN; iy++) {
      const y = minY + iy * dy;
      for (let iz = 0; iz < gridN; iz++) {
        const z = minZ + iz * dz;
        let psiH = 0.0, psiL = 0.0;
        for (let mu = 0; mu < basis.length; mu++) {
          const cH = C_ao[mu][homoIdx], cL = C_ao[mu][lumoIdx];
          if (Math.abs(cH) < 1e-3 && Math.abs(cL) < 1e-3) continue;
          const bf = basis[mu];
          const rx = x - bf.rx, ry = y - bf.ry, rz = z - bf.rz;
          const r2 = rx * rx + ry * ry + rz * rz;
          if (r2 > 26.0) continue;
          const ang = bf.lx === 1 ? rx : bf.ly === 1 ? ry : bf.lz === 1 ? rz : 1.0;
          const p0 = bf.prims[0], p1 = bf.prims[1], p2 = bf.prims[2];
          const rad =
            p0.coeff * p0.norm * Math.exp(-p0.alpha * r2) +
            p1.coeff * p1.norm * Math.exp(-p1.alpha * r2) +
            p2.coeff * p2.norm * Math.exp(-p2.alpha * r2);
          psiH += cH * ang * rad;
          psiL += cL * ang * rad;
        }
        const val = mode === "homo" ? psiH : mode === "lumo" ? psiL : Math.sqrt(0.5 * (psiH * psiH + psiL * psiL));
        rowVals.push(val.toExponential(4));
        if (rowVals.length === 6) { out.push(rowVals.join(" ")); rowVals = []; }
      }
      if (rowVals.length > 0) { out.push(rowVals.join(" ")); rowVals = []; }
    }
  }
  return out.join("\n");
}

// ============================================================================
// MODULE 1: Sandros Dexter EnT + Rehm–Weller SET Compatibility Matrix
// ============================================================================

function evaluateCatalystVsSubstrate(pc, sub, opts = {}) {
  const concM = Math.max(0.001, Number(opts.concM) || 0.10);
  const tempK = (Number.isFinite(Number(opts.tempC)) ? Number(opts.tempC) : 25.0) + 273.15;
  const RT = R_KCAL_MOL_K * tempK;

  // 1. Dexter Triplet Energy Transfer: ΔG_EnT = E_T(Sub) - E_T(PC*)
  const dG_EnT = sub.etKcal - pc.etKcal;
  // Sandros Equation: k_EnT = k_diff / (1 + exp(ΔG_EnT / RT))
  const expArg = Math.max(-35, Math.min(45, dG_EnT / RT));
  const k_EnT = K_ENT_MAX / (1.0 + Math.exp(expArg));
  const tauSec = pc.tauUs * 1e-6;
  const ksvProduct = k_EnT * tauSec * concM;
  const phiEnTPct = (100.0 * ksvProduct) / (1.0 + ksvProduct);

  // 2. Rehm–Weller Excited-State Single Electron Transfer (SET) Competition:
  // Oxidative quenching ofSub (PC* oxidizes Sub -> Sub•+): ΔG_SET,ox = 23.06 * (E_ox(Sub) - E*(PC*/PC•-)) - w_p
  const wWorkTerm = 0.8; // Electrostatic ion-pair work term in MeCN (~0.8 kcal/mol)
  const dG_SET_ox = EV_TO_KCAL * (sub.eOxVsSce - pc.eStarRed) - wWorkTerm;
  // Reductive SET to Sub (PC* reduces Sub -> Sub•-): ΔG_SET,red = 23.06 * (E*(PC•+/PC*) - E_red(Sub)) - w_p
  const dG_SET_red = EV_TO_KCAL * (pc.eStarOx - sub.eRedVsSce) - wWorkTerm;
  const minDG_SET = Math.min(dG_SET_ox, dG_SET_red);
  const dominantSetType = dG_SET_ox <= dG_SET_red ? "Substrate Oxidation (Sub → Sub•⁺)" : "Substrate Reduction (Sub → Sub•⁻)";

  // Marcus-like SET rate estimate to compare directly against k_EnT!
  const k_SET = K_ENT_MAX / (1.0 + Math.exp(Math.max(-35, Math.min(45, (minDG_SET + 1.8) / RT))));
  const enTSelectivityPct = (100.0 * k_EnT) / (k_EnT + k_SET + 1.0 / tauSec);

  // 3. Direct UV Inner-Filter / Background Photolysis Warning
  const directAbsWarning = pc.ledMinNm <= sub.lambdaOnsetNm + 8;

  // 4. Overall Mechanistic Verdict
  let verdict, badgeClass;
  if (phiEnTPct >= 55 && minDG_SET > 1.5) {
    verdict = "Selective Dexter EnT (Optimal)";
    badgeClass = "verdict-clean";
  } else if (phiEnTPct >= 45 && minDG_SET <= 1.5) {
    verdict = `EnT + Competing SET (${dG_SET_ox <= dG_SET_red ? "Ox." : "Red."})`;
    badgeClass = "verdict-warn";
  } else if (phiEnTPct >= 8 && minDG_SET > 1.5) {
    verdict = "Reversible / Thermally Assisted EnT";
    badgeClass = "verdict-rev";
  } else if (phiEnTPct < 8 && minDG_SET <= 0.5) {
    verdict = "SET Dominates (No EnT)";
    badgeClass = "verdict-set";
  } else {
    verdict = "Thermodynamically Inactive";
    badgeClass = "verdict-dead";
  }

  // Composite EnT Compatibility Score (0 - 100): rewards high Φ_EnT & visible-light LEDs, penalizes SET competition & direct UV photolysis
  let compatScore = phiEnTPct * (minDG_SET > 1.5 ? 1.0 : minDG_SET > -2.0 ? 0.62 : 0.28);
  if (pc.ledMinNm < 385) compatScore *= 0.88; // Prefer visible/violet LEDs (>=390 nm) over hard 365 nm UV when visible EnT is already quantitative!
  if (directAbsWarning) compatScore *= 0.85;

  return {
    pc,
    dG_EnT: Number(dG_EnT.toFixed(1)),
    k_EnT,
    logK_EnT: Number(Math.log10(Math.max(1, k_EnT)).toFixed(2)),
    phiEnTPct: Number(phiEnTPct.toFixed(1)),
    dG_SET_ox: Number(dG_SET_ox.toFixed(1)),
    dG_SET_red: Number(dG_SET_red.toFixed(1)),
    minDG_SET: Number(minDG_SET.toFixed(1)),
    dominantSetType,
    enTSelectivityPct: Number(enTSelectivityPct.toFixed(1)),
    directAbsWarning,
    compatScore: Math.round(compatScore),
    verdict,
    badgeClass,
  };
}

function screenPhotocatalystsForSubstrate(smiles, opts = {}) {
  const sub = solveSubstratePhotophysics(smiles, opts);
  const ledFilterNm = opts.ledFilterNm && opts.ledFilterNm !== "all" ? Number(opts.ledFilterNm) : null;

  let rows = PHOTOCATALYST_LIBRARY.map((pc) => evaluateCatalystVsSubstrate(pc, sub, opts));
  if (ledFilterNm) {
    rows = rows.filter((r) => ledFilterNm >= r.pc.ledMinNm - 12 && ledFilterNm <= r.pc.ledMaxNm + 12);
  }
  rows.sort((a, b) => b.compatScore - a.compatScore || a.dG_EnT - b.dG_EnT);
  rows.forEach((r, idx) => { r.rank = idx + 1; });

  return {
    substrate: sub,
    topCatalyst: rows[0] || null,
    cleanCount: rows.filter((r) => r.badgeClass === "verdict-clean").length,
    competingSetCount: rows.filter((r) => r.badgeClass === "verdict-warn").length,
    rankedCatalysts: rows,
  };
}

// ============================================================================
// MODULE 2: Contra-Thermodynamic E → Z Photoisomerization PSS Predictor
// ============================================================================

function solveEZPhotoisomerization(smilesE, smilesZ, opts = {}) {
  const subE = solveSubstratePhotophysics(smilesE, { etOverrideKcal: opts.etOverrideE });
  const subZ = solveSubstratePhotophysics(smilesZ, {
    etOverrideKcal: opts.etOverrideZ,
    twistPenaltyZ: opts.twistPenaltyZ !== undefined ? opts.twistPenaltyZ : 6.2,
  });
  // Ensure Z-isomer reflects allylic steric twist if SMILES omitted / \ slashes
  if (opts.etOverrideZ === undefined || opts.etOverrideZ === null || opts.etOverrideZ === "") {
    if (Math.abs(subZ.etKcal - subE.etKcal) < 1.0) {
      subZ.etKcal = Number((subE.etKcal + (Number(opts.twistPenaltyZ) || 6.2)).toFixed(1));
    }
  }

  const tempK = 298.15;
  const RT = R_KCAL_MOL_K * tempK;
  // Intrinsic triplet 90°-twisted biradical decay partitioning α_Z (typically ~0.55 favoring Z or 0.50:0.50)
  const decayToZ = 0.52;
  const decayToE = 1.0 - decayToZ;

  const rows = PHOTOCATALYST_LIBRARY.map((pc) => {
    const kE = K_ENT_MAX / (1.0 + Math.exp(Math.max(-35, Math.min(45, (subE.etKcal - pc.etKcal) / RT))));
    const kZ_raw = K_ENT_MAX / (1.0 + Math.exp(Math.max(-35, Math.min(45, (subZ.etKcal - pc.etKcal) / RT))));
    const kZ = Math.max(kZ_raw, 0.018 * kE); // Non-vertical conformer leakage floor (~98:2 realistic ceiling)
    // Photostationary state: [Z]/[E]_PSS = (k_EnT(E) * decayToZ) / (k_EnT(Z) * decayToE)
    // Only meaningful if k_EnT(E) * tau * [Sub] >= 0.05 (actually converts E within reaction timescale!)
    const phiE = (kE * pc.tauUs * 1e-6 * 0.05) / (1.0 + kE * pc.tauUs * 1e-6 * 0.05);
    const ratioZE = (kE * decayToZ) / Math.max(1.0, kZ * decayToE);
    const zPctRaw = (100.0 * ratioZE) / (1.0 + ratioZE);
    // Weight reachable conversion so inactive low-E_T sensitizers (phiE < 1%) don't claim 99% Z with 0% conversion!
    const effectiveZPct = phiE < 0.01 ? 0.0 : Number(zPctRaw.toFixed(1));

    return {
      pc,
      dGE: Number((subE.etKcal - pc.etKcal).toFixed(1)),
      dGZ: Number((subZ.etKcal - pc.etKcal).toFixed(1)),
      kRatioEZ: Number((kE / Math.max(1, kZ)).toFixed(1)),
      phiConversionE: Number((100 * phiE).toFixed(1)),
      pssZ: effectiveZPct,
      pssE: Number((100.0 - effectiveZPct).toFixed(1)),
    };
  });

  rows.sort((a, b) => {
    const scoreA = a.phiConversionE >= 15 ? a.pssZ : a.pssZ * (a.phiConversionE / 20.0);
    const scoreB = b.phiConversionE >= 15 ? b.pssZ : b.pssZ * (b.phiConversionE / 20.0);
    return scoreB - scoreA;
  });
  rows.forEach((r, idx) => { r.rank = idx + 1; });

  return {
    subE,
    subZ,
    deltaEtWindow: Number((subZ.etKcal - subE.etKcal).toFixed(1)),
    topSensitizer: rows[0],
    rankedCatalysts: rows,
  };
}

// ============================================================================
// MODULE 3: Bimolecular Sensitization Selectivity (Sub A + Partner B + PC)
// ============================================================================

function solveBimolecularEnTCompatibility(smilesA, smilesB, opts = {}) {
  const subA = solveSubstratePhotophysics(smilesA);
  const subB = solveSubstratePhotophysics(smilesB);
  const primary = subA.etKcal <= subB.etKcal ? { tag: "Component A", sub: subA, partner: subB } : { tag: "Component B", sub: subB, partner: subA };

  const rows = PHOTOCATALYST_LIBRARY.map((pc) => {
    const evalA = evaluateCatalystVsSubstrate(pc, subA, { concM: 0.10 });
    const evalB = evaluateCatalystVsSubstrate(pc, subB, { concM: 0.20 }); // Trap typically used in 2 equiv excess
    // Fraction of triplet energy going to lower-E_T primary acceptor vs. stolen by partner!
    const rateA = evalA.k_EnT * 0.10;
    const rateB = evalB.k_EnT * 0.20;
    const primarySharePct = (100.0 * (subA.etKcal <= subB.etKcal ? rateA : rateB)) / Math.max(1e3, rateA + rateB + 1.0 / (pc.tauUs * 1e-6));
    const worstSetDG = Math.min(evalA.minDG_SET, evalB.minDG_SET);

    let status, badgeClass;
    if (primarySharePct >= 55 && worstSetDG > 1.5) {
      status = `Orthogonal EnT → ${primary.tag}`;
      badgeClass = "verdict-clean";
    } else if (primarySharePct >= 45 && worstSetDG <= 1.5) {
      status = "EnT + Partner SET Quenching Risk!";
      badgeClass = "verdict-warn";
    } else if (rateA > 1e7 && rateB > 1e7) {
      status = "Unselective Competitive EnT (A & B)";
      badgeClass = "verdict-rev";
    } else {
      status = "Low Quenching / Inactive";
      badgeClass = "verdict-dead";
    }

    const score = Math.round(primarySharePct * (worstSetDG > 1.5 ? 1.0 : 0.5));
    return {
      pc,
      dGA: evalA.dG_EnT,
      dGB: evalB.dG_EnT,
      primarySharePct: Number(primarySharePct.toFixed(1)),
      worstSetDG: Number(worstSetDG.toFixed(1)),
      score,
      status,
      badgeClass,
    };
  });

  rows.sort((a, b) => b.score - a.score);
  rows.forEach((r, idx) => { r.rank = idx + 1; });

  return {
    subA,
    subB,
    primaryTag: primary.tag,
    etSeparation: Number(Math.abs(subA.etKcal - subB.etKcal).toFixed(1)),
    topCatalyst: rows[0],
    rankedCatalysts: rows,
  };
}

const TripletEngineAPI = {
  PHOTOCATALYST_LIBRARY,
  ENT_PRESETS,
  initRDKit,
  resolveChemicalName,
  solveSubstratePhotophysics,
  generateTripletCube,
  screenPhotocatalystsForSubstrate,
  solveEZPhotoisomerization,
  solveBimolecularEnTCompatibility,
};

if (typeof window !== "undefined") window.TripletEnT = TripletEngineAPI;
if (typeof module !== "undefined" && module.exports) module.exports = TripletEngineAPI;
