// Canyon Courier — the canyon itself: the floor and ceiling the plane flies
// between, the dirt strip at the end of each leg, the far mesas, the clouds,
// the rocks and cacti, and the wind. Everything is seeded from the leg, so a
// leg always looks and flies the same.

import { COLORS, VIEW_H } from './config.js';
import { makeRng, range, intIn, layeredSines, smoothstep } from './random.js';

const STRIP_Y = 610;
const STRIP_FLAT = 780;
const STRIP_BLEND = 260;

export class Canyon {
  constructor(leg) {
    this.leg = leg;
    const rng = makeRng(leg.seed * 7919 + 13);
    // Smooth ridges: three sines each, seeded phases, for floor and channel.
    this.floorPhases = [
      [38, 0.0011, range(rng, 0, 6.28)],
      [26, 0.0023, range(rng, 0, 6.28)],
      [13, 0.0051, range(rng, 0, 6.28)],
    ];
    this.channelPhases = [
      [46, 0.0009, range(rng, 0, 6.28)],
      [26, 0.0021, range(rng, 0, 6.28)],
      [12, 0.0043, range(rng, 0, 6.28)],
    ];
    this.windPhases = [
      [1.0, 0.004, range(rng, 0, 6.28)],
      [0.5, 0.011, range(rng, 0, 6.28)],
    ];
    // Far and mid mesa ridgelines, drawn in parallax.
    this.farPhases = [
      [70, 0.0016, range(rng, 0, 6.28)],
      [40, 0.0037, range(rng, 0, 6.28)],
    ];
    this.midPhases = [
      [55, 0.0026, range(rng, 0, 6.28)],
      [30, 0.0061, range(rng, 0, 6.28)],
    ];
    // Clouds drift slowly across the sky.
    this.clouds = [];
    for (let i = 0; i < 14; i++) {
      this.clouds.push({
        x: range(rng, 0, leg.length),
        y: range(rng, 40, 210),
        w: range(rng, 90, 260),
        h: range(rng, 16, 34),
        speed: range(rng, 4, 12),
      });
    }
    // Floor decoration: rocks, cacti and shrubs, kept off the strip.
    this.decor = [];
    for (let x = 500; x < leg.length - STRIP_FLAT - 200; x += range(rng, 260, 700)) {
      this.decor.push({
        x,
        kind: intIn(rng, 0, 2),
        s: range(rng, 0.7, 1.5),
      });
    }
    // The windsock stands at the strip's near end.
    this.sockX = leg.length - STRIP_FLAT + 90;
  }

  // Raw canyon floor before the strip flattens it.
  rawFloorAt(x) {
    const v = 600 + layeredSines(this.floorPhases, x);
    return Math.min(665, Math.max(520, v));
  }

  // Raw channel height before clamping.
  rawChannelAt(x) {
    const v = 400 + layeredSines(this.channelPhases, x);
    return Math.min(this.leg.channelMax, Math.max(this.leg.channelMin, v));
  }

  // Blend factor: 0 in the open canyon, 1 on the flat strip.
  stripBlend(x) {
    return smoothstep(this.leg.length - STRIP_FLAT - STRIP_BLEND, this.leg.length - STRIP_FLAT, x);
  }

  floorAt(x) {
    const b = this.stripBlend(x);
    return this.rawFloorAt(x) * (1 - b) + STRIP_Y * b;
  }

  ceilAt(x) {
    const b = this.stripBlend(x);
    const raw = this.rawFloorAt(x) - this.rawChannelAt(x);
    const flat = STRIP_Y - 430;
    return raw * (1 - b) + flat * b;
  }

  // The strip's flat ground, where a landing counts.
  get stripX() {
    return this.leg.length - STRIP_FLAT;
  }

  get stripY() {
    return STRIP_Y;
  }

  // Gusting wind at world x and time t, in px/s. Calm legs return 0.
  windAt(x, t) {
    if (!this.leg.wind) return 0;
    const g = layeredSines(this.windPhases, x + t * 90);
    return this.leg.wind * 0.55 * g;
  }

  // Far mesa ridgeline height at a parallax-shifted x.
  farRidgeAt(x) {
    return 300 + layeredSines(this.farPhases, x);
  }

  midRidgeAt(x) {
    return 380 + layeredSines(this.midPhases, x);
  }
}

// Draw one ridgeline as a band of rock: the ridge line on top, the band
// hanging below it, sky showing beneath. A distant mesa seen through the
// canyon gap, never a wall that fills the channel.
export function drawRidge(ctx, camX, parallax, ridgeAt, colorTop, colorBottom, band) {
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  for (let sx = -4; sx <= 1284; sx += 12) {
    const wx = camX * parallax + sx;
    ctx.lineTo(sx, ridgeAt(wx));
  }
  for (let sx = 1284; sx >= -4; sx -= 12) {
    const wx = camX * parallax + sx;
    ctx.lineTo(sx, ridgeAt(wx) + band);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 220, 0, 220 + band);
  g.addColorStop(0, colorTop);
  g.addColorStop(1, colorBottom);
  ctx.fillStyle = g;
  ctx.fill();
}

export { COLORS };
