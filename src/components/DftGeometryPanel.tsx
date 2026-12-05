import { useMemo, useState } from 'react';
import { Atom, Download, Play } from 'lucide-react';
import {
  computeMolecularDipoleDebye,
  DFT_METHODS,
  DFT_MOLECULES,
  runGeometryOptimization,
  type DftMethodId,
  type DftMoleculeId,
} from '../chem/dftGeometry';
import { downloadTextFile } from '../utils/ioUtils';
import { MoleculeViewer3D } from './MoleculeViewer3D';
import { ScientificPlot } from './ScientificPlot';

export function DftGeometryPanel() {
  const [molId, setMolId] = useState<DftMoleculeId>('h2o');
  const [methodId, setMethodId] = useState<DftMethodId>('b3lyp_631gd');
  const [perturbationAmp, setPerturbationAmp] = useState(0.22);
  const [showInitial, setShowInitial] = useState(false);

  const mol = DFT_MOLECULES[molId];
  const method = DFT_METHODS[methodId];

  const opt = useMemo(
    () => runGeometryOptimization(molId, methodId, perturbationAmp, 45),
    [molId, methodId, perturbationAmp]
  );

  const finalRecord = opt.history[opt.history.length - 1];
  const dipoleDebye = useMemo(
    () => computeMolecularDipoleDebye(opt.optimizedAtoms),
    [opt.optimizedAtoms]
  );

  return (
    <div className="module-grid">
      <aside className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Atom size={17} />
              5. DFT Geometry Optimisation
            </h2>
            <p className="panel-subtitle">3D structure minimization, ORCA input &amp; benchmark</p>
          </div>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Target Molecule</span>
          </div>
          <select value={molId} onChange={(e) => setMolId(e.target.value as DftMoleculeId)}>
            {(Object.keys(DFT_MOLECULES) as DftMoleculeId[]).map((id) => (
              <option key={id} value={id}>
                {DFT_MOLECULES[id].name} ({DFT_MOLECULES[id].formula}) — {DFT_MOLECULES[id].pointGroup}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Level of Theory (Functional / Basis)</span>
          </div>
          <select value={methodId} onChange={(e) => setMethodId(e.target.value as DftMethodId)}>
            {(Object.keys(DFT_METHODS) as DftMethodId[]).map((id) => (
              <option key={id} value={id}>
                {DFT_METHODS[id].label}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Initial Guess Perturbation (Å)</span>
            <span className="control-value">{perturbationAmp.toFixed(2)} Å</span>
          </div>
          <input
            type="range"
            min={0.02}
            max={0.4}
            step={0.02}
            value={perturbationAmp}
            onChange={(e) => setPerturbationAmp(Number(e.target.value))}
          />
        </div>

        <div className="toggle-row">
          <span>Preview Unoptimized Initial Guess</span>
          <input
            type="checkbox"
            checked={showInitial}
            onChange={(e) => setShowInitial(e.target.checked)}
          />
        </div>

        <hr className="divider" />
        <p className="panel-subtitle" style={{ marginBottom: '0.65rem' }}>
          <strong>Benchmark:</strong> {mol.referenceDescription}
        </p>

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadTextFile(`${molId}_${methodId}.inp`, opt.orcaInputContent, 'text/plain')}
          >
            <Download size={14} />
            ORCA .inp
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => downloadTextFile(`${molId}_opt.xyz`, opt.xyzContent, 'text/plain')}
          >
            <Download size={14} />
            Avogadro .xyz
          </button>
        </div>

        <div style={{ marginTop: '0.9rem' }}>
          <div className="control-label"><span>Generated ORCA Input</span></div>
          <div className="code-block">{opt.orcaInputContent}</div>
        </div>
      </aside>

      <div className="canvas-stack">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Electronic Energy</div>
            <div className="kpi-value">{finalRecord.energyHartree.toFixed(5)} Eh</div>
            <div className="kpi-sub">{method.id.toUpperCase()}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Optimization Status</div>
            <div className="kpi-value">
              <span className={`badge ${opt.converged ? 'badge-ok' : 'badge-warn'}`}>
                {opt.converged ? `CONVERGED (${opt.history.length - 1} steps)` : `${opt.history.length - 1} steps`}
              </span>
            </div>
            <div className="kpi-sub">Max |∇E| = {finalRecord.maxGrad.toFixed(4)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Dipole Moment</div>
            <div className="kpi-value">{dipoleDebye.toFixed(2)} D</div>
            <div className="kpi-sub">Ref: {mol.dipoleDebyeRef.toFixed(2)} D ({mol.pointGroup})</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Energy Lowering (ΔE)</div>
            <div className="kpi-value" style={{ color: 'var(--accent-emerald)' }}>
              −{(opt.history[0].relEnergyKcalMol - finalRecord.relEnergyKcalMol).toFixed(2)} kcal/mol
            </div>
            <div className="kpi-sub">Initial → Minimum</div>
          </div>
        </div>

        <div className="two-col">
          <MoleculeViewer3D
            title={`3D Structure (${showInitial ? 'Perturbed Initial' : 'Optimized Minimum'})`}
            subtitle="Drag with mouse to rotate in 3D · +/- to zoom"
            atoms={showInitial ? opt.initialAtoms : opt.optimizedAtoms}
            bonds={mol.bonds}
          />

          <ScientificPlot
            title="Geometry Optimization Convergence"
            subtitle="Relative Potential Energy (kcal/mol) & Max Gradient Norm vs Step"
            xLabel="Optimization Cycle"
            yLabel="Relative Energy (kcal/mol)"
            series={[
              {
                label: 'Rel. Energy (kcal/mol)',
                x: opt.history.map((h) => h.step),
                y: opt.history.map((h) => h.relEnergyKcalMol),
                color: '#38bdf8',
                mode: 'area',
              },
              {
                label: 'Max |∇E| × 10',
                x: opt.history.map((h) => h.step),
                y: opt.history.map((h) => h.maxGrad * 10),
                color: '#fbbf24',
                dashed: true,
              },
            ]}
            height={310}
            exportFilename={`dft_opt_${molId}.png`}
          />
        </div>

        <div className="two-col">
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <Play size={15} />
                Bond Lengths Comparison (Å)
              </h3>
            </div>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bond</th>
                    <th>Initial (Å)</th>
                    <th>Optimized (Å)</th>
                    <th>DFT Ref (Å)</th>
                    <th>Δ vs Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {opt.bondComparisons.map((b, i) => (
                    <tr key={i}>
                      <td>{b.label}</td>
                      <td>{b.initialA.toFixed(4)}</td>
                      <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{b.optimizedA.toFixed(4)}</td>
                      <td>{b.refA.toFixed(4)}</td>
                      <td>{b.errorA >= 0 ? `+${b.errorA.toFixed(4)}` : b.errorA.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Bond Angles Comparison (°)</h3>
            </div>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Angle</th>
                    <th>Initial (°)</th>
                    <th>Optimized (°)</th>
                    <th>DFT Ref (°)</th>
                    <th>Δ vs Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {opt.angleComparisons.map((a, i) => (
                    <tr key={i}>
                      <td>{a.label}</td>
                      <td>{a.initialDeg.toFixed(2)}</td>
                      <td style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>{a.optimizedDeg.toFixed(2)}</td>
                      <td>{a.refDeg.toFixed(2)}</td>
                      <td>{a.errorDeg >= 0 ? `+${a.errorDeg.toFixed(2)}` : a.errorDeg.toFixed(2)}°</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
