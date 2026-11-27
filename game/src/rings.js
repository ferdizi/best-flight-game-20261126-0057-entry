// Canyon Courier — the golden postal rings. Each leg hangs a row of them
// down the canyon; thread the centre for full mail points, clip the rim and
// the wing pays for it, miss one and the mail just goes undelivered.

import { COLORS } from './config.js';
import { makeRng, range } from './random.js';

export const RING_OUTER = 52;
export const RING_CLEAN = 30;

export function buildRings(leg, canyon) {
  const rng = makeRng(leg.seed * 104729 + 7);
  const rings = [];
  const first = 1300;
  const last = leg.length - 1600;
  for (let i = 0; i < leg.rings; i++) {
    const x = first + (i * (last - first)) / Math.max(1, leg.rings - 1);
    const mid = (canyon.floorAt(x) + canyon.ceilAt(x)) / 2;
    const y = Math.min(
      canyon.floorAt(x) - 90,
      Math.max(canyon.ceilAt(x) + 90, mid + range(rng, -55, 55)),
    );
    rings.push({ x, y, passed: false, missed: false, graze: false, flash: 0 });
  }
  return rings;
}

// The plane crossed ring.x this frame: judge the pass by how close to the
// centre it was. Returns 'clean', 'graze', 'miss' or null.
export function judgeRing(plane, prevX, ring) {
  if (ring.passed || ring.missed) return null;
  if (prevX < ring.x && plane.x >= ring.x) {
    const dy = Math.abs(plane.y - ring.y);
    if (dy <= RING_CLEAN) {
      ring.passed = true;
      ring.flash = 1;
      return 'clean';
    }
    if (dy <= RING_OUTER) {
      ring.passed = true;
      ring.graze = true;
      ring.flash = 1;
      return 'graze';
    }
    ring.missed = true;
    return 'miss';
  }
  return null;
}

export function drawRing(ctx, ring, camX, camY, time) {
  const sx = ring.x - camX;
  if (sx < -90 || sx > 1370) return;
  const sy = ring.y - camY;
  const pulse = ring.flash > 0 ? ring.flash : 0;
  const glow = 10 + pulse * 26 + Math.sin(time * 3 + ring.x * 0.01) * 3;
  ctx.save();
  ctx.translate(sx, sy);
  // Halo so the next ring reads from far away.
  ctx.beginPath();
  ctx.ellipse(0, 0, RING_OUTER + glow * 0.4, RING_OUTER + glow * 0.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(242, 183, 5, ${0.10 + pulse * 0.25})`;
  ctx.fill();
  // The hoop itself: a thick golden band with a red thread.
  ctx.lineWidth = 11;
  ctx.strokeStyle = COLORS.ringGold;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, RING_OUTER, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.ringRed;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 22;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, RING_OUTER, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // A little mail flag on top so the ring reads as a delivery target.
  ctx.fillStyle = ring.passed ? COLORS.hudGreen : COLORS.ringRed;
  ctx.fillRect(-2, -RING_OUTER - 26, 4, 26);
  ctx.beginPath();
  ctx.moveTo(2, -RING_OUTER - 26);
  ctx.lineTo(24, -RING_OUTER - 20);
  ctx.lineTo(2, -RING_OUTER - 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
