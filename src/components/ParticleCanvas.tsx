import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface ParticleBurstHandle {
  emitCellBurst: (x: number, y: number, color: string, count?: number) => void;
  emitAllClearCelebration: (centerX: number, centerY: number) => void;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  gravity: number;
  shape: 'rect' | 'diamond' | 'strip';
}

const POOL_SIZE = 320;
const CELEBRATION_COLORS = ['#F0B44C', '#E6923D', '#4B84D8', '#2A9D8F', '#D96B5E', '#F7D277', '#8E6BC4', '#F2F4F8'];

export const ParticleCanvas = forwardRef<ParticleBurstHandle>(function ParticleCanvas(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poolRef = useRef<Particle[]>([]);
  const cursorRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const runningRef = useRef(false);

  if (poolRef.current.length === 0) {
    poolRef.current = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      color: '#F0B44C',
      alpha: 1,
      life: 0,
      maxLife: 1,
      rotation: 0,
      vRot: 0,
      gravity: 400,
      shape: 'rect',
    }));
  }

  const startLoop = () => {
    if (runningRef.current) return;
    runningRef.current = true;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        runningRef.current = false;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        runningRef.current = false;
        return;
      }

      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      let anyActive = false;
      const pool = poolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        anyActive = true;
        p.vy += p.gravity * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;

        const progress = p.life / p.maxLife;
        p.alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;

        if (p.shape === 'strip') {
          ctx.fillRect(-p.size * 0.9, -p.size * 0.28, p.size * 1.8, p.size * 0.56);
        } else if (p.shape === 'diamond') {
          const s = p.size * 0.75;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          const half = p.size * 0.5;
          ctx.fillRect(-half, -half, p.size, p.size);
        }

        ctx.restore();
      }
      ctx.restore();

      if (anyActive) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        runningRef.current = false;
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const spawn = (opts: Omit<Particle, 'active' | 'life' | 'alpha'>) => {
    const pool = poolRef.current;
    const p = pool[cursorRef.current % POOL_SIZE];
    cursorRef.current = (cursorRef.current + 1) % POOL_SIZE;
    p.active = true;
    p.x = opts.x;
    p.y = opts.y;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.size = opts.size;
    p.color = opts.color;
    p.alpha = 1;
    p.life = 0;
    p.maxLife = opts.maxLife;
    p.rotation = opts.rotation;
    p.vRot = opts.vRot;
    p.gravity = opts.gravity;
    p.shape = opts.shape;
  };

  useImperativeHandle(ref, () => ({
    emitCellBurst(x: number, y: number, color: string, count: number = 5) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 190;
        spawn({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          size: 4 + Math.random() * 5,
          color: i === 0 ? '#F7E7C4' : color,
          maxLife: 0.42 + Math.random() * 0.28,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10,
          gravity: 540,
          shape: i % 2 === 0 ? 'rect' : 'diamond',
        });
      }
      startLoop();
    },
    emitAllClearCelebration(centerX: number, centerY: number) {
      // Primary golden fireworks ring burst from board center
      for (let i = 0; i < 95; i++) {
        const angle = (Math.PI * 2 * i) / 95 + (Math.random() - 0.5) * 0.14;
        const speed = 160 + Math.random() * 340;
        const color = CELEBRATION_COLORS[i % CELEBRATION_COLORS.length];
        spawn({
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 120,
          size: 6 + Math.random() * 7,
          color,
          maxLife: 1.05 + Math.random() * 0.75,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 13,
          gravity: 340,
          shape: i % 3 === 0 ? 'strip' : i % 3 === 1 ? 'diamond' : 'rect',
        });
      }

      // Secondary corner confetti cannons
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const origins = [
        { x: vw * 0.18, y: vh * 0.72, dir: -0.9 },
        { x: vw * 0.82, y: vh * 0.72, dir: -2.2 },
      ];
      for (const o of origins) {
        for (let i = 0; i < 40; i++) {
          const angle = o.dir + (Math.random() - 0.5) * 0.9;
          const speed = 280 + Math.random() * 320;
          spawn({
            x: o.x,
            y: o.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 6 + Math.random() * 6,
            color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
            maxLife: 1.2 + Math.random() * 0.8,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 12,
            gravity: 380,
            shape: 'strip',
          });
        }
      }
      startLoop();
    },
  }));

  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="particle-canvas"
      className="fixed inset-0 z-40 pointer-events-none"
      aria-hidden="true"
    />
  );
});
