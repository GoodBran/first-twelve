// A confetti burst and a chime for a finished test. Everything is drawn on one temporary canvas
// laid over the page, which removes itself when the last piece has fallen.

export type Celebration = 'perfect' | 'complete';

interface Piece {
  x: number; y: number; vx: number; vy: number;
  spin: number; turn: number; flip: number; flipRate: number;
  w: number; h: number; color: string; round: boolean; delay: number;
}

const GRAVITY = 1500; // px/s²
const DRAG = 1.9; // per second
const LIFETIME = 2.8; // seconds

export function celebrate(kind: Celebration, origin?: Element | null): void {
  window.dispatchEvent(new CustomEvent('sound:play', { detail: { name: kind === 'perfect' ? 'sparkle' : 'success' } }));
  if (kind === 'perfect') window.dispatchEvent(new CustomEvent('sound:play', { detail: { name: 'confetti' } }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'celebration';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();

  const scale = Math.min(2, devicePixelRatio || 1);
  const size = () => {
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };
  size();
  addEventListener('resize', size);

  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const colors = [token('--accent', '#1550e6'), token('--pop', '#ff3d8b'), '#ffc93c', '#2ad4c4', '#8b5cf6'];

  const box = origin?.getBoundingClientRect();
  const cx = box ? box.left + box.width / 2 : innerWidth / 2;
  const cy = box ? box.top + box.height / 2 : innerHeight / 3;
  const pieces: Piece[] = [];
  const spray = (x: number, y: number, count: number, angle: number, spread: number, speed: number, delay = 0) => {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.45 + Math.random() * 0.75);
      const round = Math.random() < 0.22;
      pieces.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        spin: Math.random() * Math.PI, turn: (Math.random() - 0.5) * 14,
        flip: Math.random() * Math.PI, flipRate: 6 + Math.random() * 10,
        w: round ? 5 : 6 + Math.random() * 5, h: round ? 5 : 9 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)], round, delay: delay + Math.random() * 0.06,
      });
    }
  };
  const up = -Math.PI / 2;
  if (kind === 'perfect') {
    spray(cx, cy, 90, up, Math.PI * 1.1, 1050);
    // Two cannons from the lower corners, a beat later, crossing over the board.
    spray(0, innerHeight, 70, -Math.PI / 3, 0.5, 1700, 0.18);
    spray(innerWidth, innerHeight, 70, (-2 * Math.PI) / 3, 0.5, 1700, 0.18);
  } else {
    spray(cx, cy, 55, up, Math.PI * 0.9, 850);
  }

  let last = performance.now();
  const start = last;
  const frame = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    const age = (now - start) / 1000;
    last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    let alive = false;
    for (const p of pieces) {
      if (age < p.delay) { alive = true; continue; }
      const damp = Math.exp(-DRAG * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + GRAVITY * dt * 0.55;
      p.x += p.vx * dt + Math.sin(p.flip) * 18 * dt; // a little side-to-side flutter
      p.y += p.vy * dt;
      p.spin += p.turn * dt;
      p.flip += p.flipRate * dt;
      const fade = Math.min(1, (LIFETIME - (age - p.delay)) / 0.5);
      if (fade <= 0 || p.y > innerHeight + 40) continue;
      alive = true;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.scale(1, Math.cos(p.flip)); // turning over in the air
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (alive) requestAnimationFrame(frame);
    else {
      removeEventListener('resize', size);
      canvas.remove();
    }
  };
  requestAnimationFrame(frame);
}
