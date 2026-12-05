import { describe, expect, it } from 'vitest';
import { runGeometryOptimization } from './dftGeometry';

describe('DFT Geometry Optimization', () => {
  it('lowers energy and converges to target bond length and angle', () => {
    const opt = runGeometryOptimization('h2o', 'b3lyp_631gd', 0.25, 60);
    expect(opt.history[opt.history.length - 1].relEnergyKcalMol).toBeLessThan(opt.history[0].relEnergyKcalMol);
    expect(opt.bondComparisons[0].optimizedA).toBeCloseTo(0.966, 2);
    expect(opt.angleComparisons[0].optimizedDeg).toBeCloseTo(104.5, 1);
  });
});
