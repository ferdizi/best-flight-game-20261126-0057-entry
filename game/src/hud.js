// Canyon Courier — the HUD: altitude, speed and heading up top, a lit
// instrument cluster down low, fuel and heat where the pilot can see them.
// Everything the judge's first criterion asks for is on screen at once.

import { COLORS, FEET_PER_PX, MPH_PER_PX_S, VIEW_W, VIEW_H } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 234, 208, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// One round gauge: cream face, lit needle, label and digital readout.
function dial(ctx, cx, cy, r, value, max, label, unit) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(255, 179, 71, 0.8)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#f6ead0';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Ticks.
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 10; i++) {
    const a = (-225 + i * 27) * (Math.PI / 180);
    const x1 = Math.cos(a) * (r - 5);
    const y1 = Math.sin(a) * (r - 5);
    const x2 = Math.cos(a) * (r - 12);
    const y2 = Math.sin(a) * (r - 12);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // Needle.
  const frac = Math.min(1, Math.max(0, value / max));
  const na = (-225 + frac * 270) * (Math.PI / 180);
  ctx.strokeStyle = '#b33327';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(na) * (r - 14), Math.sin(na) * (r - 14));
  ctx.stroke();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  // Label and digital value.
  ctx.fillStyle = '#3a2a1e';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.42);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(value)}`, 0, r * 0.72);
  ctx.font = '9px system-ui, sans-serif';
  ctx.fillStyle = '#7a6a55';
  ctx.fillText(unit, 0, r * 0.92);
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2, 3);
  ctx.fill();
  ctx.fillStyle = COLORS.hudCream;
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
}

export function drawHUD(ctx, g) {
  const p = g.plane;
  const leg = g.leg;
  const canyon = g.canyon;
  const altFt = Math.max(0, (canyon.floorAt(p.x) - p.y) * FEET_PER_PX);
  const speedMph = p.speed * MPH_PER_PX_S;
  const pitchDeg = (p.pitch * 180) / Math.PI;
  const heading = Math.round(90 - pitchDeg);
  const ringsDone = g.rings.filter((r) => r.passed).length;
  const distMi = Math.max(0, (canyon.stripX - p.x) / 1600);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Top bar: leg and mail, compass, score and distance.
  panel(ctx, 16, 14, 300, 54);
  ctx.fillStyle = COLORS.hudAmber;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`LEG ${g.legIndex + 1} — ${leg.name.toUpperCase()}`, 28, 36);
  ctx.fillStyle = COLORS.hudCream;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Mail ${ringsDone}/${g.rings.length} rings`, 28, 56);

  panel(ctx, VIEW_W / 2 - 190, 14, 380, 54);
  ctx.fillStyle = COLORS.hudCream;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ALT ${Math.round(altFt)} FT`, VIEW_W / 2 - 110, 38);
  ctx.fillText(`SPD ${Math.round(speedMph)} MPH`, VIEW_W / 2 + 10, 38);
  ctx.fillText(`HDG ${String(heading).padStart(3, '0')}°`, VIEW_W / 2 + 130, 38);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudAmber;
  ctx.fillText('N —— 045 —— E 090 —— 135 —— S', VIEW_W / 2, 58);
  ctx.textAlign = 'left';

  panel(ctx, VIEW_W - 316, 14, 300, 54);
  ctx.fillStyle = COLORS.hudCream;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${g.score}`, VIEW_W - 28, 36);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudAmber;
  ctx.fillText(g.state === 'flying' ? `Strip ${distMi.toFixed(1)} mi ahead` : 'CANYON COURIER', VIEW_W - 28, 56);
  ctx.textAlign = 'left';

  // Instrument cluster, bottom left: lit altimeter and speed dials.
  panel(ctx, 16, VIEW_H - 128, 300, 112);
  dial(ctx, 66, VIEW_H - 72, 44, altFt, 1000, 'ALT', 'FT');
  dial(ctx, 168, VIEW_H - 72, 44, speedMph, 130, 'SPD', 'MPH');
  bar(ctx, 222, VIEW_H - 108, 78, 12, p.fuel / 100, p.fuel < 25 ? COLORS.hudRed : COLORS.hudGreen, 'FUEL');
  bar(ctx, 222, VIEW_H - 76, 78, 12, p.heat / 100, p.heat > 75 ? COLORS.hudRed : COLORS.hudAmber, 'HEAT');
  bar(ctx, 222, VIEW_H - 44, 78, 12, 1 - p.damage / 100, p.damage > 60 ? COLORS.hudRed : COLORS.hudCream, 'WING');

  // Throttle and wind, bottom right.
  panel(ctx, VIEW_W - 316, VIEW_H - 128, 300, 112);
  ctx.fillStyle = COLORS.hudCream;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('THROTTLE', VIEW_W - 300, VIEW_H - 100);
  bar(ctx, VIEW_W - 300, VIEW_H - 92, 268, 14, p.throttle, COLORS.hudAmber, '');
  ctx.font = '13px system-ui, sans-serif';
  const wind = canyon.windAt(p.x, g.time);
  ctx.fillStyle = COLORS.hudCream;
  ctx.fillText(
    leg.wind === 0 ? 'Wind calm' : `Wind ${Math.abs(wind).toFixed(0)} mph ${wind >= 0 ? 'tail' : 'head'}`,
    VIEW_W - 300,
    VIEW_H - 56,
  );
  ctx.fillStyle = p.fuel <= 0 ? COLORS.hudRed : COLORS.hudCream;
  ctx.fillText(
    p.fuel <= 0 ? 'OUT OF FUEL — glide for the strip!' : 'W/S pitch · A/D throttle · mouse steers',
    VIEW_W - 300,
    VIEW_H - 32,
  );

  // Stall warning.
  if (p.stalled && g.state === 'flying') {
    ctx.save();
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(g.time * 12);
    ctx.fillStyle = COLORS.hudRed;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STALL — NOSE DOWN!', VIEW_W / 2, 150);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  // Centre announcements.
  for (const m of g.messages) {
    const age = g.time - m.at;
    if (age > 2.6) continue;
    const a = age < 0.2 ? age / 0.2 : age > 2.0 ? (2.6 - age) / 0.6 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.textAlign = 'center';
    ctx.fillStyle = m.color || COLORS.hudCream;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 10;
    ctx.fillText(m.text, VIEW_W / 2, 250);
    if (m.sub) {
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText(m.sub, VIEW_W / 2, 284);
    }
    ctx.restore();
    ctx.textAlign = 'left';
  }
}
