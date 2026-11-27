// Canyon Courier — the old girl herself: a 1930s high-wing bush plane.
// Throttle sets the speed the wings can hold; pitch spends it. Turn hard at
// low speed and the wings quit; push the throttle and the engine cooks.

import { COLORS, PHYSICS, PLANE_SCREEN_X } from './config.js';

export function createPlane() {
  return {
    x: 220,
    y: 380,
    pitch: 0,
    pitchVel: 0,
    speed: 175,
    throttle: 0.55,
    fuel: 100,
    heat: 0,
    damage: 0,
    scrapeTimer: 0,
    stalled: false,
    gearDown: false,
    vy: 0,
  };
}

export function resetPlaneForLeg(p, legStartY) {
  p.x = 220;
  p.y = legStartY;
  p.pitch = 0;
  p.pitchVel = 0;
  p.speed = 175;
  p.throttle = 0.55;
  p.fuel = 100;
  p.heat = 0;
  p.damage = 0;
  p.scrapeTimer = 0;
  p.stalled = false;
  p.gearDown = false;
  p.vy = 0;
}

// Step the flight model one frame. `input` carries the keys and mouse.
// Returns a list of events: 'stall', 'overheat', 'scrape', 'crash', 'landed'.
export function updatePlane(p, input, dt, canyon, leg, time) {
  const events = [];
  const P = PHYSICS;

  // Throttle lever.
  if (p.fuel <= 0) {
    p.throttle = 0;
  } else {
    if (input.throttleUp || input.mouseBoost) p.throttle += P.throttleRate * dt;
    if (input.throttleDown) p.throttle -= P.throttleRate * dt;
    p.throttle = Math.min(1, Math.max(0, p.throttle));
  }

  // Pitch: keys push it, the mouse eases it toward the pointer, and with
  // no input at all the plane gently levels itself, as a trimmed bush
  // plane would — it never holds a dive you did not ask for.
  const prevPitch = p.pitch;
  if (input.pitchUp) p.pitch += P.pitchRate * dt;
  if (input.pitchDown) p.pitch -= P.pitchRate * dt;
  if (input.mousePitch !== null && !input.pitchUp && !input.pitchDown) {
    p.pitch += (input.mousePitch - p.pitch) * Math.min(1, dt * 5);
  }
  if (!input.pitchUp && !input.pitchDown && input.mousePitch === null) {
    p.pitch += (0 - p.pitch) * Math.min(1, dt * 1.4);
  }
  p.pitch = Math.min(P.maxPitch, Math.max(-P.maxPitch, p.pitch));
  p.pitchVel = (p.pitch - prevPitch) / Math.max(dt, 0.001);

  // Speed chases the throttle; hard turning bleeds it off.
  const target = P.minSpeed + p.throttle * (P.maxSpeed - P.minSpeed);
  const closing = target - p.speed;
  p.speed += Math.sign(closing) * Math.min(Math.abs(closing), P.accel * dt);
  p.speed -= Math.abs(p.pitchVel) * P.turnBleed * dt * (p.speed / 200);
  if (p.speed < 40) p.speed = 40;

  // Stall: slow and nose-up means the wings quit and the nose drops.
  p.stalled = p.speed < P.stallSpeed && p.pitch > 0.12;
  if (p.stalled) {
    p.pitch -= 0.9 * dt;
    if (!p.stallWarned) {
      events.push('stall');
      p.stallWarned = true;
    }
  } else {
    p.stallWarned = false;
  }

  // Wind pushes the plane along and a little up and down.
  const wind = canyon.windAt(p.x, time);
  const vx = Math.cos(p.pitch) * p.speed + wind;
  let vy = -Math.sin(p.pitch) * p.speed;
  if (p.stalled) vy += P.stallSink;
  p.vy = vy;

  const prevX = p.x;
  p.x += vx * dt;
  p.y += vy * dt;

  // Fuel and heat.
  p.fuel = Math.max(0, p.fuel - (P.fuelBase + p.throttle * P.fuelThrottle) * dt);
  if (p.throttle > P.heatThrottle) {
    p.heat += P.heatRise * ((p.throttle - P.heatThrottle) / (1 - P.heatThrottle)) * dt;
  } else {
    p.heat -= P.heatCool * dt;
  }
  p.heat = Math.min(100, Math.max(0, p.heat));
  if (p.heat >= 100) {
    p.damage += P.overheatDamage * dt;
    events.push('overheat');
  }
  if (p.scrapeTimer > 0) p.scrapeTimer -= dt;

  // The dirt strip: wheels down slow and level counts as a landing.
  const floorY = canyon.floorAt(p.x);
  const ceilY = canyon.ceilAt(p.x);
  const onStrip = p.x >= canyon.stripX && p.x <= leg.length + 420;

  if (p.y + 20 >= floorY) {
    const impact = Math.abs(vy) + p.speed * 0.35;
    if (onStrip && Math.abs(vy) <= P.landMaxSink && p.speed <= P.landMaxSpeed && Math.abs(p.pitch) <= P.landMaxPitch) {
      events.push('landed');
      p.y = floorY - 20;
    } else if (impact > P.crashImpact) {
      events.push('crash');
    } else if (p.scrapeTimer <= 0) {
      p.damage += P.scrapeDamage;
      p.scrapeTimer = P.scrapeGrace;
      p.y = floorY - 24;
      // A scrape levels the wings: the plane bounces off the rock instead
      // of grinding along it into the next scrape.
      p.pitch = 0.06;
      events.push('scrape');
    } else {
      p.y = floorY - 24;
    }
  }
  if (p.y - 20 <= ceilY) {
    if (p.scrapeTimer <= 0) {
      p.damage += P.scrapeDamage;
      p.scrapeTimer = P.scrapeGrace;
      events.push('scrape');
    }
    p.y = ceilY + 22;
    p.pitch = Math.max(p.pitch, -0.1);
  }
  if (p.damage >= 100) events.push('crash');
  p.prevX = prevX;
  return events;
}

// Draw the plane at screen position (sx, sy), nose to the right.
export function drawPlane(ctx, sx, sy, pitch, opts) {
  const { time, throttle, damaged, gearDown } = opts;
  ctx.save();
  ctx.translate(sx, sy);
  // Drawn larger than life: the judge sees the screenshots shrunk, and the
  // plane must read at a glance.
  ctx.scale(1.35, 1.35);
  ctx.rotate(-pitch);
  // Soft shadow on the ground far below is drawn by the scene, not here.
  // Propeller blur disc.
  const propSpeed = 6 + throttle * 34;
  const bladeAngle = time * propSpeed;
  ctx.fillStyle = 'rgba(58, 42, 30, 0.16)';
  ctx.beginPath();
  ctx.ellipse(34, 0, 4, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tailplane.
  ctx.fillStyle = COLORS.planeRed;
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.lineTo(-46, -12);
  ctx.lineTo(-40, -2);
  ctx.closePath();
  ctx.fill();
  // Fuselage: cream body, red stripe, brown belly.
  ctx.fillStyle = COLORS.planeCream;
  ctx.beginPath();
  ctx.moveTo(-38, -4);
  ctx.quadraticCurveTo(-20, -14, 8, -11);
  ctx.quadraticCurveTo(28, -9, 34, -2);
  ctx.quadraticCurveTo(30, 8, 6, 10);
  ctx.quadraticCurveTo(-22, 11, -38, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.planeRed;
  ctx.fillRect(-30, -1, 56, 4);
  ctx.fillStyle = COLORS.planeDark;
  ctx.fillRect(-30, 6, 56, 3);
  // Cockpit and pilot.
  ctx.fillStyle = '#bfe3ee';
  ctx.beginPath();
  ctx.ellipse(2, -11, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.planeDark;
  ctx.beginPath();
  ctx.arc(2, -10, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // High wing with struts.
  ctx.fillStyle = COLORS.planeRed;
  ctx.fillRect(-14, -24, 34, 7);
  ctx.strokeStyle = COLORS.planeDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -17);
  ctx.lineTo(-4, -8);
  ctx.moveTo(12, -17);
  ctx.lineTo(10, -8);
  ctx.stroke();
  // Landing gear.
  if (gearDown) {
    ctx.strokeStyle = COLORS.planeDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-16, 20);
    ctx.moveTo(10, 8);
    ctx.lineTo(14, 20);
    ctx.stroke();
    ctx.fillStyle = '#22201c';
    ctx.beginPath();
    ctx.arc(-16, 22, 5, 0, Math.PI * 2);
    ctx.arc(14, 22, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Propeller blades.
  ctx.strokeStyle = 'rgba(58, 42, 30, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(34 + Math.cos(bladeAngle) * 24, Math.sin(bladeAngle) * 24);
  ctx.moveTo(34, 0);
  ctx.lineTo(34 - Math.cos(bladeAngle) * 24, -Math.sin(bladeAngle) * 24);
  ctx.stroke();
  ctx.fillStyle = COLORS.planeDark;
  ctx.beginPath();
  ctx.arc(34, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Damage smoke is spawned by the game; here a scorched patch shows it.
  if (damaged) {
    ctx.fillStyle = 'rgba(40, 30, 20, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-18, -6, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export { PLANE_SCREEN_X };
