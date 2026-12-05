import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { AtomSpec, BondTerm } from '../chem/dftGeometry';
import { setupHiDpiCanvas, useElementWidth } from '../utils/ioUtils';

export interface MoleculeViewer3DProps {
  title: string;
  subtitle?: string;
  atoms: readonly AtomSpec[];
  bonds: readonly BondTerm[];
  displacementVectors?: readonly [number, number, number][];
  animateMode?: boolean;
  height?: number;
}

export function MoleculeViewer3D({
  title,
  subtitle,
  atoms,
  bonds,
  displacementVectors,
  animateMode = false,
  height = 310,
}: MoleculeViewer3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useElementWidth(containerRef, 480);

  const [yaw, setYaw] = useState(0.55);
  const [pitch, setPitch] = useState(0.32);
  const [zoom, setZoom] = useState(1.0);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const phaseRef = useRef(0);

  useEffect(() => {
    let rafId = 0;

    const renderFrame = (timeMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = setupHiDpiCanvas(canvas, width, height);
      if (!ctx) return;

      if (animateMode && displacementVectors) {
        phaseRef.current = Math.sin(timeMs * 0.008) * 0.28;
      } else {
        phaseRef.current = 0;
      }

      ctx.fillStyle = '#060a12';
      ctx.fillRect(0, 0, width, height);

      // Center coordinates
      const n = atoms.length;
      if (n === 0) return;
      let cx = 0, cy = 0, cz = 0;
      for (const a of atoms) {
        cx += a.x;
        cy += a.y;
        cz += a.z;
      }
      cx /= n;
      cy /= n;
      cz /= n;

      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

      const scale = Math.min(width, height) * 0.22 * zoom;
      const camDist = 6.5;

      const projected = atoms.map((a, idx) => {
        const disp = displacementVectors?.[idx];
        const dx = (a.x - cx) + (disp ? disp[0] * phaseRef.current : 0);
        const dy = (a.y - cy) + (disp ? disp[1] * phaseRef.current : 0);
        const dz = (a.z - cz) + (disp ? disp[2] * phaseRef.current : 0);

        // Rotate Y then X
        const x1 = dx * cosY - dz * sinY;
        const z1 = dx * sinY + dz * cosY;
        const y2 = dy * cosP - z1 * sinP;
        const z2 = dy * sinP + z1 * cosP;

        const persp = camDist / Math.max(1.5, camDist - z2);
        return {
          idx,
          atom: a,
          sx: width / 2 + x1 * scale * persp,
          sy: height / 2 - y2 * scale * persp,
          depth: z2,
          rPx: Math.max(8, a.radius * scale * 0.42 * persp),
          disp,
        };
      });

      // Draw bonds first (sorted by avg depth)
      const sortedBonds = [...bonds].sort((b1, b2) => {
        const d1 = 0.5 * (projected[b1.i].depth + projected[b1.j].depth);
        const d2 = 0.5 * (projected[b2.i].depth + projected[b2.j].depth);
        return d1 - d2;
      });

      for (const b of sortedBonds) {
        const p1 = projected[b.i];
        const p2 = projected[b.j];
        if (!p1 || !p2) continue;

        const dx = p2.sx - p1.sx;
        const dy = p2.sy - p1.sy;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;

        const offsets = b.order === 2 ? [-3.2, 3.2] : b.order === 1.5 ? [-2.5, 2.5] : [0];
        offsets.forEach((off, oi) => {
          ctx.strokeStyle = b.order === 1.5 && oi === 1 ? '#38bdf8' : '#64748b';
          ctx.lineWidth = b.order === 1 ? 4 : 2.6;
          ctx.setLineDash(b.order === 1.5 && oi === 1 ? [5, 4] : []);
          ctx.beginPath();
          ctx.moveTo(p1.sx + nx * off, p1.sy + ny * off);
          ctx.lineTo(p2.sx + nx * off, p2.sy + ny * off);
          ctx.stroke();
        });
        ctx.setLineDash([]);
      }

      // Draw atoms back-to-front
      const sortedAtoms = [...projected].sort((a, b) => a.depth - b.depth);
      for (const p of sortedAtoms) {
        const grad = ctx.createRadialGradient(
          p.sx - p.rPx * 0.3,
          p.sy - p.rPx * 0.3,
          p.rPx * 0.12,
          p.sx,
          p.sy,
          p.rPx
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, p.atom.color);
        grad.addColorStop(1, '#0f172a');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.rPx, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Atom label
        ctx.fillStyle = p.atom.element === 'H' ? '#0f172a' : '#f8fafc';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${p.atom.element}${p.idx + 1}`, p.sx, p.sy);

        // Displacement arrow if vibrational mode selected
        if (p.disp) {
          const vx = p.disp[0] * cosY - p.disp[2] * sinY;
          const vz = p.disp[0] * sinY + p.disp[2] * cosY;
          const vy = p.disp[1] * cosP - vz * sinP;
          const arrowLen = 42;
          const ex = p.sx + vx * arrowLen;
          const ey = p.sy - vy * arrowLen;
          if (Math.hypot(ex - p.sx, ey - p.sy) > 4) {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.sx, p.sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(ex, ey, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (animateMode && displacementVectors) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (animateMode && displacementVectors) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      renderFrame(0);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [atoms, bonds, displacementVectors, animateMode, width, height, yaw, pitch, zoom]);

  return (
    <div className="canvas-box">
      <div className="panel-header" style={{ marginBottom: '0.5rem' }}>
        <div>
          <h3 className="panel-title">{title}</h3>
          {subtitle && <p className="panel-subtitle">{subtitle}</p>}
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))}>
            +
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}>
            -
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setYaw(0.55);
              setPitch(0.32);
              setZoom(1.0);
            }}
          >
            <RotateCcw size={13} />
            Reset View
          </button>
        </div>
      </div>
      <div className="canvas-wrapper" ref={containerRef}>
        <canvas
          ref={canvasRef}
          style={{ height: `${height}px`, cursor: 'grab' }}
          onMouseDown={(e) => {
            dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.x;
            const dy = e.clientY - dragRef.current.y;
            dragRef.current = { active: true, x: e.clientX, y: e.clientY };
            setYaw((y) => y + dx * 0.01);
            setPitch((p) => p + dy * 0.01);
          }}
          onMouseUp={() => {
            dragRef.current.active = false;
          }}
          onMouseLeave={() => {
            dragRef.current.active = false;
          }}
        />
      </div>
    </div>
  );
}
