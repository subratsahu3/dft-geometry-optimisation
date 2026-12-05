import { clamp } from './mathUtils';

export type DftMoleculeId =
  | 'h2o'
  | 'nh3'
  | 'ch4'
  | 'co2'
  | 'ch2o'
  | 'c2h4'
  | 'ch3oh'
  | 'c6h6';

export type DftMethodId = 'hf_sto3g' | 'b3lyp_631gd' | 'pbe0_tzvp' | 'wb97xd_tzvp';

export interface DftMethodSpec {
  id: DftMethodId;
  label: string;
  orcaKeyword: string;
  bondScaleFactor: number; // systematic bond-length offset vs B3LYP/TZVP reference
  irScaleFactor: number;
  energyOffsetHartree: number;
}

export const DFT_METHODS: Record<DftMethodId, DftMethodSpec> = {
  hf_sto3g: {
    id: 'hf_sto3g',
    label: 'HF / STO-3G (Minimal Basis)',
    orcaKeyword: '! HF STO-3G Opt Freq',
    bondScaleFactor: 1.018,
    irScaleFactor: 0.895,
    energyOffsetHartree: 0.42,
  },
  b3lyp_631gd: {
    id: 'b3lyp_631gd',
    label: 'B3LYP / 6-31G(d) (Hybrid DFT)',
    orcaKeyword: '! B3LYP 6-31G(d) Opt Freq',
    bondScaleFactor: 1.004,
    irScaleFactor: 0.9614,
    energyOffsetHartree: 0.04,
  },
  pbe0_tzvp: {
    id: 'pbe0_tzvp',
    label: 'PBE0 / def2-TZVP (Hybrid Meta)',
    orcaKeyword: '! PBE0 def2-TZVP TightOpt Freq',
    bondScaleFactor: 0.998,
    irScaleFactor: 0.955,
    energyOffsetHartree: 0.02,
  },
  wb97xd_tzvp: {
    id: 'wb97xd_tzvp',
    label: 'wB97X-D3 / def2-TZVP (Range-Sep)',
    orcaKeyword: '! wB97X-D3 def2-TZVP TightOpt Freq',
    bondScaleFactor: 0.996,
    irScaleFactor: 0.949,
    energyOffsetHartree: 0.0,
  },
};

export interface AtomSpec {
  element: string;
  mass: number; // amu
  charge: number; // partial Mulliken charge (e)
  radius: number; // display radius
  color: string;
  x: number; // Angstrom
  y: number;
  z: number;
}

export interface BondTerm {
  i: number;
  j: number;
  order: 1 | 1.5 | 2 | 3;
  rEq: number; // Angstrom (B3LYP/def2-TZVP reference)
  kStretch: number; // eV / A^2 (or kcal/mol/A^2 scaled)
}

export interface AngleTerm {
  i: number;
  j: number; // vertex atom
  k: number;
  thetaEqDeg: number;
  kBend: number;
}

export interface DftMoleculeSpec {
  id: DftMoleculeId;
  name: string;
  formula: string;
  pointGroup: string;
  baseEnergyHartree: number;
  dipoleDebyeRef: number;
  atoms: AtomSpec[];
  bonds: BondTerm[];
  angles: AngleTerm[];
  planarGroups?: number[][]; // groups of 4 atom indices kept planar
  referenceDescription: string;
}

const EL_PROPS: Record<string, { mass: number; radius: number; color: string }> = {
  H: { mass: 1.00794, radius: 0.28, color: '#e2e8f0' },
  C: { mass: 12.011, radius: 0.44, color: '#64748b' },
  N: { mass: 14.0067, radius: 0.42, color: '#38bdf8' },
  O: { mass: 15.9994, radius: 0.40, color: '#fb7185' },
};

function mkAtom(element: string, charge: number, x: number, y: number, z: number): AtomSpec {
  const p = EL_PROPS[element] ?? { mass: 12, radius: 0.4, color: '#94a3b8' };
  return { element, mass: p.mass, charge, radius: p.radius, color: p.color, x, y, z };
}

export const DFT_MOLECULES: Record<DftMoleculeId, DftMoleculeSpec> = {
  h2o: {
    id: 'h2o',
    name: 'Water',
    formula: 'H2O',
    pointGroup: 'C2v',
    baseEnergyHartree: -76.4328,
    dipoleDebyeRef: 1.85,
    referenceDescription: 'B3LYP/def2-TZVP: r(O-H) = 0.962 A, <(H-O-H) = 104.5 deg',
    atoms: [
      mkAtom('O', -0.76, 0.0, 0.0, 0.117),
      mkAtom('H', 0.38, 0.0, 0.757, -0.469),
      mkAtom('H', 0.38, 0.0, -0.757, -0.469),
    ],
    bonds: [
      { i: 0, j: 1, order: 1, rEq: 0.962, kStretch: 48.0 },
      { i: 0, j: 2, order: 1, rEq: 0.962, kStretch: 48.0 },
    ],
    angles: [{ i: 1, j: 0, k: 2, thetaEqDeg: 104.5, kBend: 4.5 }],
  },
  nh3: {
    id: 'nh3',
    name: 'Ammonia',
    formula: 'NH3',
    pointGroup: 'C3v',
    baseEnergyHartree: -56.5612,
    dipoleDebyeRef: 1.47,
    referenceDescription: 'B3LYP/def2-TZVP: r(N-H) = 1.015 A, <(H-N-H) = 107.1 deg',
    atoms: [
      mkAtom('N', -0.9, 0.0, 0.0, 0.12),
      mkAtom('H', 0.3, 0.94, 0.0, -0.27),
      mkAtom('H', 0.3, -0.47, 0.814, -0.27),
      mkAtom('H', 0.3, -0.47, -0.814, -0.27),
    ],
    bonds: [
      { i: 0, j: 1, order: 1, rEq: 1.015, kStretch: 42.0 },
      { i: 0, j: 2, order: 1, rEq: 1.015, kStretch: 42.0 },
      { i: 0, j: 3, order: 1, rEq: 1.015, kStretch: 42.0 },
    ],
    angles: [
      { i: 1, j: 0, k: 2, thetaEqDeg: 107.1, kBend: 4.2 },
      { i: 1, j: 0, k: 3, thetaEqDeg: 107.1, kBend: 4.2 },
      { i: 2, j: 0, k: 3, thetaEqDeg: 107.1, kBend: 4.2 },
    ],
  },
  ch4: {
    id: 'ch4',
    name: 'Methane',
    formula: 'CH4',
    pointGroup: 'Td',
    baseEnergyHartree: -40.5236,
    dipoleDebyeRef: 0.0,
    referenceDescription: 'B3LYP/def2-TZVP: r(C-H) = 1.089 A, <(H-C-H) = 109.47 deg',
    atoms: [
      mkAtom('C', -0.48, 0.0, 0.0, 0.0),
      mkAtom('H', 0.12, 0.629, 0.629, 0.629),
      mkAtom('H', 0.12, -0.629, -0.629, 0.629),
      mkAtom('H', 0.12, -0.629, 0.629, -0.629),
      mkAtom('H', 0.12, 0.629, -0.629, -0.629),
    ],
    bonds: [
      { i: 0, j: 1, order: 1, rEq: 1.089, kStretch: 34.0 },
      { i: 0, j: 2, order: 1, rEq: 1.089, kStretch: 34.0 },
      { i: 0, j: 3, order: 1, rEq: 1.089, kStretch: 34.0 },
      { i: 0, j: 4, order: 1, rEq: 1.089, kStretch: 34.0 },
    ],
    angles: [
      { i: 1, j: 0, k: 2, thetaEqDeg: 109.47, kBend: 3.6 },
      { i: 1, j: 0, k: 3, thetaEqDeg: 109.47, kBend: 3.6 },
      { i: 1, j: 0, k: 4, thetaEqDeg: 109.47, kBend: 3.6 },
      { i: 2, j: 0, k: 3, thetaEqDeg: 109.47, kBend: 3.6 },
      { i: 2, j: 0, k: 4, thetaEqDeg: 109.47, kBend: 3.6 },
      { i: 3, j: 0, k: 4, thetaEqDeg: 109.47, kBend: 3.6 },
    ],
  },
  co2: {
    id: 'co2',
    name: 'Carbon Dioxide',
    formula: 'CO2',
    pointGroup: 'D∞h',
    baseEnergyHartree: -188.6145,
    dipoleDebyeRef: 0.0,
    referenceDescription: 'B3LYP/def2-TZVP: r(C=O) = 1.160 A, <(O-C-O) = 180.0 deg',
    atoms: [
      mkAtom('C', 0.72, 0.0, 0.0, 0.0),
      mkAtom('O', -0.36, -1.16, 0.0, 0.0),
      mkAtom('O', -0.36, 1.16, 0.0, 0.0),
    ],
    bonds: [
      { i: 0, j: 1, order: 2, rEq: 1.16, kStretch: 92.0 },
      { i: 0, j: 2, order: 2, rEq: 1.16, kStretch: 92.0 },
    ],
    angles: [{ i: 1, j: 0, k: 2, thetaEqDeg: 180.0, kBend: 6.2 }],
  },
  ch2o: {
    id: 'ch2o',
    name: 'Formaldehyde',
    formula: 'CH2O',
    pointGroup: 'C2v',
    baseEnergyHartree: -114.5184,
    dipoleDebyeRef: 2.33,
    referenceDescription: 'B3LYP/def2-TZVP: r(C=O) = 1.203 A, r(C-H) = 1.104 A, <(H-C-H) = 116.3 deg',
    atoms: [
      mkAtom('C', 0.24, 0.0, 0.0, -0.53),
      mkAtom('O', -0.48, 0.0, 0.0, 0.673),
      mkAtom('H', 0.12, 0.0, 0.938, -1.11),
      mkAtom('H', 0.12, 0.0, -0.938, -1.11),
    ],
    bonds: [
      { i: 0, j: 1, order: 2, rEq: 1.203, kStretch: 82.0 },
      { i: 0, j: 2, order: 1, rEq: 1.104, kStretch: 32.0 },
      { i: 0, j: 3, order: 1, rEq: 1.104, kStretch: 32.0 },
    ],
    angles: [
      { i: 1, j: 0, k: 2, thetaEqDeg: 121.85, kBend: 4.5 },
      { i: 1, j: 0, k: 3, thetaEqDeg: 121.85, kBend: 4.5 },
      { i: 2, j: 0, k: 3, thetaEqDeg: 116.3, kBend: 3.8 },
    ],
    planarGroups: [[0, 1, 2, 3]],
  },
  c2h4: {
    id: 'c2h4',
    name: 'Ethylene',
    formula: 'C2H4',
    pointGroup: 'D2h',
    baseEnergyHartree: -78.5912,
    dipoleDebyeRef: 0.0,
    referenceDescription: 'B3LYP/def2-TZVP: r(C=C) = 1.329 A, r(C-H) = 1.084 A, <(H-C-H) = 116.6 deg',
    atoms: [
      mkAtom('C', -0.26, -0.664, 0.0, 0.0),
      mkAtom('C', -0.26, 0.664, 0.0, 0.0),
      mkAtom('H', 0.13, -1.23, 0.923, 0.0),
      mkAtom('H', 0.13, -1.23, -0.923, 0.0),
      mkAtom('H', 0.13, 1.23, 0.923, 0.0),
      mkAtom('H', 0.13, 1.23, -0.923, 0.0),
    ],
    bonds: [
      { i: 0, j: 1, order: 2, rEq: 1.329, kStretch: 66.0 },
      { i: 0, j: 2, order: 1, rEq: 1.084, kStretch: 35.0 },
      { i: 0, j: 3, order: 1, rEq: 1.084, kStretch: 35.0 },
      { i: 1, j: 4, order: 1, rEq: 1.084, kStretch: 35.0 },
      { i: 1, j: 5, order: 1, rEq: 1.084, kStretch: 35.0 },
    ],
    angles: [
      { i: 1, j: 0, k: 2, thetaEqDeg: 121.7, kBend: 4.0 },
      { i: 1, j: 0, k: 3, thetaEqDeg: 121.7, kBend: 4.0 },
      { i: 2, j: 0, k: 3, thetaEqDeg: 116.6, kBend: 3.4 },
      { i: 0, j: 1, k: 4, thetaEqDeg: 121.7, kBend: 4.0 },
      { i: 0, j: 1, k: 5, thetaEqDeg: 121.7, kBend: 4.0 },
      { i: 4, j: 1, k: 5, thetaEqDeg: 116.6, kBend: 3.4 },
    ],
    planarGroups: [
      [0, 1, 2, 3],
      [1, 0, 4, 5],
    ],
  },
  ch3oh: {
    id: 'ch3oh',
    name: 'Methanol',
    formula: 'CH3OH',
    pointGroup: 'Cs',
    baseEnergyHartree: -115.7294,
    dipoleDebyeRef: 1.7,
    referenceDescription: 'B3LYP/def2-TZVP: r(C-O) = 1.421 A, r(O-H) = 0.961 A, <(C-O-H) = 108.9 deg',
    atoms: [
      mkAtom('C', 0.14, -0.66, 0.0, 0.0),
      mkAtom('O', -0.64, 0.76, 0.0, 0.0),
      mkAtom('H', 0.38, 1.08, 0.90, 0.0),
      mkAtom('H', 0.04, -1.03, 0.51, 0.89),
      mkAtom('H', 0.04, -1.03, 0.51, -0.89),
      mkAtom('H', 0.04, -1.03, -1.03, 0.0),
    ],
    bonds: [
      { i: 0, j: 1, order: 1, rEq: 1.421, kStretch: 36.0 },
      { i: 1, j: 2, order: 1, rEq: 0.961, kStretch: 48.0 },
      { i: 0, j: 3, order: 1, rEq: 1.093, kStretch: 34.0 },
      { i: 0, j: 4, order: 1, rEq: 1.093, kStretch: 34.0 },
      { i: 0, j: 5, order: 1, rEq: 1.093, kStretch: 34.0 },
    ],
    angles: [
      { i: 0, j: 1, k: 2, thetaEqDeg: 108.9, kBend: 4.2 },
      { i: 1, j: 0, k: 3, thetaEqDeg: 109.5, kBend: 3.8 },
      { i: 1, j: 0, k: 4, thetaEqDeg: 109.5, kBend: 3.8 },
      { i: 1, j: 0, k: 5, thetaEqDeg: 109.5, kBend: 3.8 },
      { i: 3, j: 0, k: 4, thetaEqDeg: 109.4, kBend: 3.4 },
      { i: 3, j: 0, k: 5, thetaEqDeg: 109.4, kBend: 3.4 },
      { i: 4, j: 0, k: 5, thetaEqDeg: 109.4, kBend: 3.4 },
    ],
  },
  c6h6: {
    id: 'c6h6',
    name: 'Benzene',
    formula: 'C6H6',
    pointGroup: 'D6h',
    baseEnergyHartree: -232.2485,
    dipoleDebyeRef: 0.0,
    referenceDescription: 'B3LYP/def2-TZVP: r(C-C) = 1.392 A, r(C-H) = 1.084 A, <(C-C-C) = 120.0 deg',
    atoms: (() => {
      const rCC = 1.392;
      const rCH = 1.084;
      const arr: AtomSpec[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        arr.push(mkAtom('C', -0.12, rCC * Math.cos(a), rCC * Math.sin(a), 0));
      }
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        arr.push(mkAtom('H', 0.12, (rCC + rCH) * Math.cos(a), (rCC + rCH) * Math.sin(a), 0));
      }
      return arr;
    })(),
    bonds: (() => {
      const b: BondTerm[] = [];
      for (let k = 0; k < 6; k++) {
        b.push({ i: k, j: (k + 1) % 6, order: 1.5, rEq: 1.392, kStretch: 52.0 });
        b.push({ i: k, j: k + 6, order: 1, rEq: 1.084, kStretch: 36.0 });
      }
      return b;
    })(),
    angles: (() => {
      const ang: AngleTerm[] = [];
      for (let k = 0; k < 6; k++) {
        const prev = (k + 5) % 6;
        const next = (k + 1) % 6;
        ang.push({ i: prev, j: k, k: next, thetaEqDeg: 120.0, kBend: 5.0 });
        ang.push({ i: prev, j: k, k: k + 6, thetaEqDeg: 120.0, kBend: 3.6 });
        ang.push({ i: next, j: k, k: k + 6, thetaEqDeg: 120.0, kBend: 3.6 });
      }
      return ang;
    })(),
    planarGroups: [
      [0, 1, 2, 3],
      [2, 3, 4, 5],
      [0, 1, 5, 6],
      [3, 2, 4, 9],
    ],
  },
};

export function bondLength(a: AtomSpec, b: AtomSpec): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function bondAngleDeg(a: AtomSpec, vertex: AtomSpec, c: AtomSpec): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v1z = a.z - vertex.z;
  const v2x = c.x - vertex.x;
  const v2y = c.y - vertex.y;
  const v2z = c.z - vertex.z;
  const n1 = Math.sqrt(v1x * v1x + v1y * v1y + v1z * v1z);
  const n2 = Math.sqrt(v2x * v2x + v2y * v2y + v2z * v2z);
  if (n1 < 1e-9 || n2 < 1e-9) return 0;
  const cosT = clamp((v1x * v2x + v1y * v2y + v1z * v2z) / (n1 * n2), -1, 1);
  return (Math.acos(cosT) * 180) / Math.PI;
}

export function computeMolecularDipoleDebye(atoms: readonly AtomSpec[]): number {
  let mx = 0;
  let my = 0;
  let mz = 0;
  for (const a of atoms) {
    mx += a.charge * a.x;
    my += a.charge * a.y;
    mz += a.charge * a.z;
  }
  // 1 e * Angstrom = 4.8032 Debye
  return 4.8032 * Math.sqrt(mx * mx + my * my + mz * mz);
}

export function createPerturbedAtoms(
  molId: DftMoleculeId,
  perturbationAmp = 0.18
): AtomSpec[] {
  const mol = DFT_MOLECULES[molId];
  const amp = clamp(perturbationAmp, 0, 0.45);
  return mol.atoms.map((a, idx) => {
    const phase = idx * 1.91 + 0.7;
    return {
      ...a,
      x: a.x + amp * Math.sin(phase) * (idx === 0 ? 0.3 : 1.0),
      y: a.y + amp * Math.cos(phase * 1.3) * 0.9,
      z: a.z + amp * Math.sin(phase * 2.1) * 0.75,
    };
  });
}

/** Potential energy in Hartree-like relative scale (1 unit ~ 0.03675 Hartree = 1 eV) */
export function evaluatePotentialEnergyEv(
  atoms: readonly AtomSpec[],
  mol: DftMoleculeSpec,
  method: DftMethodSpec
): number {
  let energy = 0;
  for (const b of mol.bonds) {
    const r = bondLength(atoms[b.i], atoms[b.j]);
    const rTarget = b.rEq * method.bondScaleFactor;
    const dr = r - rTarget;
    energy += 0.5 * b.kStretch * dr * dr;
  }
  for (const ang of mol.angles) {
    const thetaRad = (bondAngleDeg(atoms[ang.i], atoms[ang.j], atoms[ang.k]) * Math.PI) / 180;
    const targetRad = (ang.thetaEqDeg * Math.PI) / 180;
    const dTheta = thetaRad - targetRad;
    energy += 0.5 * ang.kBend * dTheta * dTheta;
  }
  if (mol.planarGroups) {
    for (const grp of mol.planarGroups) {
      const a0 = atoms[grp[0]];
      const a1 = atoms[grp[1]];
      const a2 = atoms[grp[2]];
      const a3 = atoms[grp[3]];
      const ux = a1.x - a0.x, uy = a1.y - a0.y, uz = a1.z - a0.z;
      const vx = a2.x - a0.x, vy = a2.y - a0.y, vz = a2.z - a0.z;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nLen > 1e-8) {
        const wx = a3.x - a0.x, wy = a3.y - a0.y, wz = a3.z - a0.z;
        const dist = (wx * nx + wy * ny + wz * nz) / nLen;
        energy += 3.0 * dist * dist;
      }
    }
  }
  return energy;
}

export function computeCartesianGradient(
  atoms: readonly AtomSpec[],
  mol: DftMoleculeSpec,
  method: DftMethodSpec
): number[][] {
  const h = 1e-4;
  const grad: number[][] = atoms.map(() => [0, 0, 0]);
  const copy = atoms.map((a) => ({ ...a }));
  const coords: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];

  for (let i = 0; i < atoms.length; i++) {
    for (let d = 0; d < 3; d++) {
      const key = coords[d];
      const orig = copy[i][key];
      copy[i][key] = orig + h;
      const ep = evaluatePotentialEnergyEv(copy, mol, method);
      copy[i][key] = orig - h;
      const em = evaluatePotentialEnergyEv(copy, mol, method);
      copy[i][key] = orig;
      grad[i][d] = (ep - em) / (2 * h);
    }
  }
  return grad;
}

export interface OptStepRecord {
  step: number;
  energyHartree: number;
  relEnergyKcalMol: number;
  maxGrad: number;
  rmsGrad: number;
}

export interface GeometryOptResult {
  initialAtoms: AtomSpec[];
  optimizedAtoms: AtomSpec[];
  history: OptStepRecord[];
  converged: boolean;
  bondComparisons: {
    label: string;
    initialA: number;
    optimizedA: number;
    refA: number;
    errorA: number;
  }[];
  angleComparisons: {
    label: string;
    initialDeg: number;
    optimizedDeg: number;
    refDeg: number;
    errorDeg: number;
  }[];
  xyzContent: string;
  orcaInputContent: string;
}

export function runGeometryOptimization(
  molId: DftMoleculeId,
  methodId: DftMethodId,
  perturbationAmp = 0.18,
  maxSteps = 45
): GeometryOptResult {
  const mol = DFT_MOLECULES[molId];
  const method = DFT_METHODS[methodId];
  const initialAtoms = createPerturbedAtoms(molId, perturbationAmp);
  const current = initialAtoms.map((a) => ({ ...a }));

  const history: OptStepRecord[] = [];
  let converged = false;
  let alpha = 0.014;
  const vel: number[][] = current.map(() => [0, 0, 0]);
  const momentum = 0.45;

  for (let step = 0; step <= maxSteps; step++) {
    const eEv = evaluatePotentialEnergyEv(current, mol, method);
    const eHartree = mol.baseEnergyHartree + method.energyOffsetHartree + eEv * 0.0367493;
    const grad = computeCartesianGradient(current, mol, method);
    let maxG = 0;
    let sumSq = 0;
    for (const g of grad) {
      for (const comp of g) {
        const ag = Math.abs(comp);
        if (ag > maxG) maxG = ag;
        sumSq += comp * comp;
      }
    }
    const rmsG = Math.sqrt(sumSq / Math.max(1, current.length * 3));
    history.push({
      step,
      energyHartree: eHartree,
      relEnergyKcalMol: eEv * 23.0605,
      maxGrad: maxG,
      rmsGrad: rmsG,
    });

    if (maxG < 0.004 && step > 0) {
      converged = true;
      break;
    }

    // Backtracking line search with Nesterov/heavy-ball momentum
    let stepSize = alpha;
    for (let bt = 0; bt < 8; bt++) {
      const trial = current.map((a, idx) => ({
        ...a,
        x: a.x + momentum * vel[idx][0] - stepSize * grad[idx][0],
        y: a.y + momentum * vel[idx][1] - stepSize * grad[idx][1],
        z: a.z + momentum * vel[idx][2] - stepSize * grad[idx][2],
      }));
      const eTrial = evaluatePotentialEnergyEv(trial, mol, method);
      if (eTrial <= eEv || bt === 7) {
        for (let idx = 0; idx < current.length; idx++) {
          vel[idx][0] = trial[idx].x - current[idx].x;
          vel[idx][1] = trial[idx].y - current[idx].y;
          vel[idx][2] = trial[idx].z - current[idx].z;
          current[idx] = trial[idx];
        }
        if (eTrial < eEv) alpha = Math.min(0.035, stepSize * 1.12);
        break;
      }
      vel[0][0] = 0;
      stepSize *= 0.5;
    }
  }

  // Center molecule at origin
  const cx = current.reduce((s, a) => s + a.x, 0) / current.length;
  const cy = current.reduce((s, a) => s + a.y, 0) / current.length;
  const cz = current.reduce((s, a) => s + a.z, 0) / current.length;
  for (const a of current) {
    a.x -= cx;
    a.y -= cy;
    a.z -= cz;
  }

  const bondComparisons = mol.bonds.map((b) => {
    const label = `${mol.atoms[b.i].element}${b.i + 1}-${mol.atoms[b.j].element}${b.j + 1}`;
    const optA = bondLength(current[b.i], current[b.j]);
    return {
      label,
      initialA: bondLength(initialAtoms[b.i], initialAtoms[b.j]),
      optimizedA: optA,
      refA: b.rEq,
      errorA: optA - b.rEq,
    };
  });

  const angleComparisons = mol.angles.slice(0, 6).map((ang) => {
    const label = `${mol.atoms[ang.i].element}${ang.i + 1}-${mol.atoms[ang.j].element}${ang.j + 1}-${mol.atoms[ang.k].element}${ang.k + 1}`;
    const optDeg = bondAngleDeg(current[ang.i], current[ang.j], current[ang.k]);
    return {
      label,
      initialDeg: bondAngleDeg(initialAtoms[ang.i], initialAtoms[ang.j], initialAtoms[ang.k]),
      optimizedDeg: optDeg,
      refDeg: ang.thetaEqDeg,
      errorDeg: optDeg - ang.thetaEqDeg,
    };
  });

  const xyzLines = [
    `${current.length}`,
    `${mol.name} (${mol.formula}) - ${method.label} optimized geometry`,
    ...current.map(
      (a) =>
        `${a.element.padEnd(3, ' ')} ${a.x.toFixed(6).padStart(11, ' ')} ${a.y.toFixed(6).padStart(11, ' ')} ${a.z.toFixed(6).padStart(11, ' ')}`
    ),
  ];
  const xyzContent = xyzLines.join('\n');

  const orcaInputContent = [
    `# ORCA Input File generated by Chemistry Lab Workbench`,
    method.orcaKeyword,
    `%pal nprocs 4 end`,
    `* xyz 0 1`,
    ...current.map(
      (a) =>
        `  ${a.element.padEnd(3, ' ')} ${a.x.toFixed(6).padStart(11, ' ')} ${a.y.toFixed(6).padStart(11, ' ')} ${a.z.toFixed(6).padStart(11, ' ')}`
    ),
    `*`,
  ].join('\n');

  return {
    initialAtoms,
    optimizedAtoms: current,
    history,
    converged,
    bondComparisons,
    angleComparisons,
    xyzContent,
    orcaInputContent,
  };
}
