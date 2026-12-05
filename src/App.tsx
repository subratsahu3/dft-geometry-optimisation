import { useState } from 'react';
import { Atom } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DftGeometryPanel } from './components/DftGeometryPanel';

export function App() {
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <ErrorBoundary moduleName="Molecular Geometry Optimisation Using DFT" onReset={() => setResetCounter((c) => c + 1)}>
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-icon">
                <Atom size={21} />
              </div>
              <div>
                <h1 className="brand-title">Molecular Geometry Optimisation Using DFT</h1>
                <p className="brand-subtitle">3D structure minimization, bond-length/angle benchmarks & ORCA/XYZ input export</p>
              </div>
            </div>
            <div className="status-pill" title="100% client-side offline-ready workbench">
              <span className="status-dot" />
              24/7 OFFLINE READY
            </div>
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary
            key={resetCounter}
            moduleName="Molecular Geometry Optimisation Using DFT"
            onReset={() => setResetCounter((c) => c + 1)}
          >
            <DftGeometryPanel />
          </ErrorBoundary>
        </main>

        <footer className="app-footer">
          Molecular Geometry Optimisation Using DFT · Deployed on GitHub Pages · 100% Client-Side Numerical &amp; Analytical Workbench
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
