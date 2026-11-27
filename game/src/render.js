// Canyon Courier — the scene: teal sky, sun, drifting clouds, layered ochre
// mesas, the slot canyon's rock walls, the river, the dirt strip, the rings
// and the plane itself. One style for sky and terrain alike.

import { COLORS, VIEW_W, VIEW_H, PLANE_SCREEN_X } from './config.js';
import { drawRidge } from './terrain.js';
import { drawRing } from './rings.js';
import { drawPlane } from './plane.js';

function drawSky(ctx, canyon, camX, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyHorizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun with a warm halo, upper right.
  const sunX = VIEW_W - 220;
  const sunY = 110;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
  glow.addColorStop(0, COLORS.sunGlow);
  glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift with time and a little parallax.
  ctx.fillStyle = 'rgba(255, 250, 238, 0.85)';
  for (const c of canyon.clouds) {
    const sx = (((c.x + time * c.speed - camX * 0.12) % 2600) + 2600) % 2600 - 600;
    if (sx < -320 || sx > VIEW_W + 60) continue;
    ctx.beginPath();
    ctx.ellipse(sx, c.y, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + c.w * 0.28, c.y + 6, c.w / 3, c.h / 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWalls(ctx, canyon, camX, camY) {
  // Ceiling rock: fill from the top down to the ceiling line.
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(VIEW_W + 4, -4);
  for (let sx = VIEW_W + 4; sx >= -4; sx -= 12) {
    ctx.lineTo(sx, canyon.ceilAt(camX + sx) - camY);
  }
  ctx.closePath();
  const cg = ctx.createLinearGradient(0, 0, 0, 320);
  cg.addColorStop(0, COLORS.rockDeep);
  cg.addColorStop(1, COLORS.rockMid);
  ctx.fillStyle = cg;
  ctx.fill();
  // Strata bands inside the ceiling rock.
  ctx.strokeStyle = 'rgba(93, 52, 24, 0.5)';
  ctx.lineWidth = 3;
  for (const off of [34, 72, 118]) {
    ctx.beginPath();
    for (let sx = -4; sx <= VIEW_W + 4; sx += 12) {
      const y = canyon.ceilAt(camX + sx) - camY - off;
      if (y < -4) continue;
      if (sx === -4) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();
  }
  // Floor rock: fill from the floor line down.
  ctx.beginPath();
  ctx.moveTo(-4, VIEW_H + 4);
  ctx.lineTo(VIEW_W + 4, VIEW_H + 4);
  for (let sx = VIEW_W + 4; sx >= -4; sx -= 12) {
    ctx.lineTo(sx, canyon.floorAt(camX + sx) - camY);
  }
  ctx.closePath();
  const fg = ctx.createLinearGradient(0, 420, 0, VIEW_H);
  fg.addColorStop(0, COLORS.sand);
  fg.addColorStop(0.25, COLORS.sandDark);
  fg.addColorStop(1, COLORS.rockDeep);
  ctx.fillStyle = fg;
  ctx.fill();
  // The river: a blue ribbon hugging the floor, broken where the dirt
  // strip flattens the ground (no river runs through the runway).
  ctx.strokeStyle = COLORS.river;
  ctx.lineWidth = 10;
  ctx.beginPath();
  let penDown = false;
  for (let sx = -4; sx <= VIEW_W + 4; sx += 12) {
    const wx = camX + sx;
    if (canyon.stripBlend(wx) > 0.5) {
      penDown = false;
      continue;
    }
    const y = canyon.floorAt(wx) - camY + 34;
    if (!penDown) {
      ctx.moveTo(sx, y);
      penDown = true;
    } else ctx.lineTo(sx, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  penDown = false;
  for (let sx = -4; sx <= VIEW_W + 4; sx += 12) {
    const wx = camX + sx;
    if (canyon.stripBlend(wx) > 0.5) {
      penDown = false;
      continue;
    }
    const y = canyon.floorAt(wx) - camY + 30;
    if (!penDown) {
      ctx.moveTo(sx, y);
      penDown = true;
    } else ctx.lineTo(sx, y);
  }
  ctx.stroke();
  // Rocks, cacti and shrubs on the floor.
  for (const d of canyon.decor) {
    const sx = d.x - camX;
    if (sx < -60 || sx > VIEW_W + 60) continue;
    const fy = canyon.floorAt(d.x) - camY;
    ctx.fillStyle = d.kind === 0 ? COLORS.rockDark : '#4a6b2f';
    if (d.kind === 0) {
      ctx.beginPath();
      ctx.ellipse(sx, fy - 6 * d.s, 16 * d.s, 9 * d.s, 0, Math.PI, 0);
      ctx.fill();
    } else if (d.kind === 1) {
      ctx.fillRect(sx - 2 * d.s, fy - 26 * d.s, 4 * d.s, 26 * d.s);
      ctx.fillRect(sx - 10 * d.s, fy - 18 * d.s, 4 * d.s, 10 * d.s);
      ctx.fillRect(sx + 6 * d.s, fy - 14 * d.s, 4 * d.s, 8 * d.s);
    } else {
      ctx.beginPath();
      ctx.arc(sx, fy - 6 * d.s, 8 * d.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStrip(ctx, canyon, camX, camY, time) {
  const x0 = canyon.stripX - camX;
  const x1 = canyon.leg.length + 420 - camX;
  if (x1 < -20 || x0 > VIEW_W + 20) return;
  const y = canyon.stripY - camY;
  // Flat sand.
  ctx.fillStyle = COLORS.sand;
  ctx.fillRect(Math.max(-4, x0), y - 2, Math.min(VIEW_W + 8, x1) - Math.max(-4, x0), 14);
  // Runway centre dashes.
  ctx.fillStyle = '#fff8e6';
  for (let x = x0 + 30; x < x1 - 20; x += 90) {
    ctx.fillRect(x, y + 3, 46, 4);
  }
  // Windsock: pole and a cone that leans with the wind.
  const sockX = canyon.sockX - camX;
  const wind = canyon.windAt(canyon.sockX, time);
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sockX, y - 2);
  ctx.lineTo(sockX, y - 64);
  ctx.stroke();
  ctx.fillStyle = '#e2583e';
  ctx.save();
  ctx.translate(sockX, y - 64);
  ctx.rotate(wind >= 0 ? -0.5 - Math.min(0.5, Math.abs(wind) / 120) : Math.PI + 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(44, -7);
  ctx.lineTo(44, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // A little hangar and fuel drums at the far end.
  const hx = canyon.leg.length + 300 - camX;
  if (hx > -120 && hx < VIEW_W + 40) {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(hx, y - 56, 96, 56);
    ctx.fillStyle = '#b33327';
    ctx.beginPath();
    ctx.moveTo(hx - 6, y - 56);
    ctx.quadraticCurveTo(hx + 48, y - 92, hx + 102, y - 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a1e';
    ctx.fillRect(hx + 30, y - 34, 36, 34);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(hx - 30, y - 8, 9, 0, Math.PI * 2);
    ctx.arc(hx - 12, y - 8, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles, camX, camY) {
  for (const pt of particles) {
    const sx = pt.x - camX;
    const sy = pt.y - camY;
    if (sx < -20 || sx > VIEW_W + 20 || sy < -20 || sy > VIEW_H + 20) continue;
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a * (pt.alpha ?? 0.7);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(sx, sy, pt.size * (1 + (1 - a) * 1.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, g) {
  const camX = g.camX;
  const camY = g.camY;
  const time = g.time;
  drawSky(ctx, g.canyon, camX, time);
  drawRidge(ctx, camX, 0.18, (x) => g.canyon.farRidgeAt(x), COLORS.mesaFar, COLORS.mesaFarShade, 120);
  drawRidge(ctx, camX, 0.42, (x) => g.canyon.midRidgeAt(x), COLORS.mesaMid, COLORS.mesaMidShade, 100);
  drawWalls(ctx, g.canyon, camX, camY);
  drawStrip(ctx, g.canyon, camX, camY, time);
  for (const r of g.rings) {
    if (r.passed && r.flash <= 0) continue;
    drawRing(ctx, r, camX, camY, time);
  }
  drawParticles(ctx, g.particles, camX, camY);
  // Soft shadow on the floor below the plane.
  const floorY = g.canyon.floorAt(g.plane.x) - camY;
  const height = Math.max(0, floorY - (g.plane.y - camY));
  if (height < 320) {
    ctx.fillStyle = `rgba(40, 26, 14, ${0.28 * (1 - height / 320)})`;
    ctx.beginPath();
    ctx.ellipse(PLANE_SCREEN_X, floorY + 6, 46, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Speed lines at high speed.
  if (g.plane.speed > 270 && g.state === 'flying') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const ly = ((g.time * 900 + i * 173) % 700) + 10;
      const lx = VIEW_W - ((g.time * 1400 + i * 311) % (VIEW_W + 200));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 60, ly);
      ctx.stroke();
    }
  }
  drawPlane(ctx, PLANE_SCREEN_X, g.plane.y - camY, g.plane.pitch, {
    time,
    throttle: g.plane.throttle,
    damaged: g.plane.damage > 40,
    gearDown: g.plane.gearDown,
  });
}
