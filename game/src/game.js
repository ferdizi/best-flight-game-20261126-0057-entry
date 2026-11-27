// Canyon Courier — the game itself: states, the loop, input, scoring,
// particles and the camera. The flight model lives in plane.js, the drawing
// in render.js and hud.js; this file is the glue between them.

import { COLORS, LEGS, PHYSICS, PLANE_SCREEN_X, SCORES, VIEW_H, VIEW_W } from './config.js';
import { Canyon } from './terrain.js';
import { buildRings, judgeRing } from './rings.js';
import { createPlane, resetPlaneForLeg, updatePlane } from './plane.js';
import { drawScene } from './render.js';
import { drawHUD } from './hud.js';
import { SoundEngine } from './audio.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = new SoundEngine();
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false, movedAt: -10 };
    this.state = 'title';
    this.legIndex = 0;
    this.leg = LEGS[0];
    this.canyon = new Canyon(LEGS[0]);
    this.rings = buildRings(LEGS[0], this.canyon);
    this.plane = createPlane();
    this.score = 0;
    this.mail = 0;
    this.time = 0;
    this.last = 0;
    this.messages = [];
    this.particles = [];
    this.camX = 0;
    this.camY = 0;
    this.crashCause = '';
    this.legTime = 0;
    this.legScore = 0;
    this.stateAt = 0;
    this.frozen = false;
    this.fuelWarned = false;
    this.dustTimer = 0;
    this.smokeTimer = 0;
    this.wireInput();
  }

  // -- legs ---------------------------------------------------------------

  startLeg(index, silent = false) {
    this.legIndex = index;
    this.leg = LEGS[index];
    this.canyon = new Canyon(this.leg);
    this.rings = buildRings(this.leg, this.canyon);
    const midY = (this.canyon.floorAt(220) + this.canyon.ceilAt(220)) / 2;
    resetPlaneForLeg(this.plane, midY);
    this.legTime = 0;
    this.legScore = 0;
    this.fuelWarned = false;
    this.camX = 0;
    this.camY = 0;
    this.state = 'flying';
    this.stateAt = this.time;
    if (!silent) {
      this.announce(`LEG ${index + 1} — ${this.leg.name.toUpperCase()}`, this.leg.wind ? 'Gusts ahead — watch the windsock' : 'Calm air. Deliver the mail.', COLORS.hudAmber);
    }
  }

  startGame() {
    this.score = 0;
    this.mail = 0;
    this.particles = [];
    this.messages = [];
    this.startLeg(0);
    this.sound.ensure();
    this.sound.click();
  }

  // -- messages and particles ----------------------------------------------

  announce(text, sub = '', color = COLORS.hudCream) {
    this.messages.push({ text, sub, color, at: this.time });
    if (this.messages.length > 3) this.messages.shift();
  }

  burst(x, y, color, n, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 0.9,
        gravity: 60,
      });
    }
  }

  spawnTrail(dt) {
    const p = this.plane;
    this.dustTimer -= dt;
    if (this.dustTimer <= 0 && this.state === 'flying') {
      this.dustTimer = 0.05;
      this.particles.push({
        x: p.x - 42, y: p.y + 8,
        vx: -50 - p.speed * 0.25, vy: 12 + Math.random() * 14,
        life: 0.8, maxLife: 0.8, size: 3 + Math.random() * 3,
        color: '#e8c890', alpha: 0.55, gravity: 0,
      });
    }
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0 && (p.heat > 80 || p.damage > 45) && this.state === 'flying') {
      this.smokeTimer = 0.09;
      this.particles.push({
        x: p.x + 18, y: p.y - 10,
        vx: -30, vy: -46 - Math.random() * 20,
        life: 1.1, maxLife: 1.1, size: 5 + Math.random() * 4,
        color: p.heat >= 100 ? '#3a3a3a' : '#8a8a8a', alpha: 0.6, gravity: -20,
      });
    }
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.gravity ?? 0) * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  // -- input ----------------------------------------------------------------

  wireInput() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys[e.code] = true;
      this.sound.ensure();
      if (e.code === 'Enter') this.onEnter();
      if (e.code === 'KeyP' && (this.state === 'flying' || this.state === 'paused')) {
        this.state = this.state === 'paused' ? 'flying' : 'paused';
        this.announce(this.state === 'paused' ? 'PAUSED' : '', '', COLORS.hudCream);
      }
      if (e.code === 'KeyM') {
        const muted = this.sound.toggleMute();
        this.announce(muted ? 'SOUND OFF' : 'SOUND ON', '', COLORS.hudCream);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
      this.mouse.movedAt = this.time;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.mouse.down = true;
      this.sound.ensure();
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  onEnter() {
    if (this.state === 'title' || this.state === 'crashed' || this.state === 'victory') {
      this.startGame();
    } else if (this.state === 'legdone') {
      this.stateAt = this.time - 10;
    }
  }

  readInput() {
    const p = this.plane;
    const planeScreenY = p.y - this.camY;
    let mousePitch = null;
    if (this.time - this.mouse.movedAt < 2.5) {
      const dy = planeScreenY - this.mouse.y;
      mousePitch = Math.min(0.5, Math.max(-0.5, dy / 220));
    }
    return {
      pitchUp: !!this.keys['ArrowUp'] || !!this.keys['KeyW'],
      pitchDown: !!this.keys['ArrowDown'] || !!this.keys['KeyS'],
      throttleUp: !!this.keys['ArrowRight'] || !!this.keys['KeyD'],
      throttleDown: !!this.keys['ArrowLeft'] || !!this.keys['KeyA'],
      mousePitch,
      mouseBoost: this.mouse.down,
    };
  }

  // -- update ---------------------------------------------------------------

  update(dt) {
    this.time += dt;
    if (this.state === 'title') {
      // The title screen flies itself: a slow cruise down the canyon.
      this.plane.x += 130 * dt;
      if (this.plane.x > this.canyon.leg.length) this.plane.x = 220;
      this.plane.y = (this.canyon.floorAt(this.plane.x) + this.canyon.ceilAt(this.plane.x)) / 2
        + Math.sin(this.time * 0.8) * 14;
      this.plane.pitch = Math.sin(this.time * 0.5) * 0.08;
      this.camX = Math.max(0, this.plane.x - PLANE_SCREEN_X);
      this.camY = 0;
      this.updateParticles(dt);
      return;
    }
    if (this.state === 'paused') return;
    if (this.state === 'crashed' || this.state === 'victory') {
      this.updateParticles(dt);
      return;
    }
    if (this.state === 'legdone') {
      // Roll out on the strip while the banner shows.
      const p = this.plane;
      p.speed = Math.max(0, p.speed - 220 * dt);
      p.x += p.speed * dt;
      p.throttle = 0;
      this.camX = Math.max(0, p.x - PLANE_SCREEN_X);
      this.updateParticles(dt);
      if (this.time - this.stateAt > 2.4) {
        if (this.legIndex + 1 < LEGS.length) this.startLeg(this.legIndex + 1);
        else {
          this.state = 'victory';
          this.stateAt = this.time;
          this.sound.chime();
        }
      }
      return;
    }

    // Flying.
    this.legTime += dt;
    const p = this.plane;
    const prevX = p.x;
    const events = updatePlane(p, this.readInput(), dt, this.canyon, this.leg, this.time);
    p.gearDown = p.speed < 240 || p.x > this.canyon.stripX - 900;
    this.camX = Math.max(0, p.x - PLANE_SCREEN_X);
    this.camY = Math.min(130, Math.max(-60, p.y - 360));

    for (const ring of this.rings) {
      if (ring.flash > 0) ring.flash = Math.max(0, ring.flash - dt * 2);
      const result = judgeRing(p, prevX, ring);
      if (result === 'clean') {
        this.score += SCORES.ringClean;
        this.legScore += SCORES.ringClean;
        this.mail += 1;
        this.announce(`MAIL +${SCORES.ringClean}`, `${this.mail} of ${this.rings.length} rings`, COLORS.hudGreen);
        this.burst(ring.x, ring.y, '#f2b705', 14);
        this.sound.chime();
      } else if (result === 'graze') {
        this.score += SCORES.ringGraze;
        this.legScore += SCORES.ringGraze;
        this.mail += 1;
        p.damage += 12;
        this.announce('RING CLIPPED!', 'Wing damage — fly clean through the centre', COLORS.hudRed);
        this.burst(ring.x, ring.y, '#ff6b57', 10, 220);
        this.sound.graze();
      } else if (result === 'miss') {
        this.announce('MISSED RING', 'The mail stays in the bag', COLORS.hudAmber);
      }
    }

    for (const ev of events) {
      if (ev === 'stall') this.announce('STALL!', 'Nose down, throttle up', COLORS.hudRed);
      if (ev === 'scrape') {
        this.sound.thud();
        this.burst(p.x - 20, p.y + 10, '#c99a58', 8, 120);
      }
      if (ev === 'overheat') this.announce('ENGINE OVERHEAT!', 'Ease off the throttle', COLORS.hudRed);
      if (ev === 'landed') this.completeLeg();
      if (ev === 'crash') this.crash();
    }

    if (p.fuel <= 0 && !this.fuelWarned) {
      this.fuelWarned = true;
      this.announce('OUT OF FUEL!', 'Glide for the strip', COLORS.hudRed);
    }
    this.spawnTrail(dt);
    this.updateParticles(dt);
    this.sound.update(p.throttle, p.speed, true);
  }

  completeLeg() {
    const p = this.plane;
    const softness = Math.max(
      0,
      1 - (Math.abs(p.vy) / PHYSICS.landMaxSink) * 0.5 - (p.speed / PHYSICS.landMaxSpeed) * 0.5,
    );
    const landingBonus = Math.round(SCORES.landingSoftMax * softness);
    const timeBonus = Math.max(0, Math.round((120 - this.legTime) * 4));
    const gained = SCORES.legComplete + landingBonus + timeBonus;
    this.score += gained;
    this.legScore += gained;
    this.state = 'legdone';
    this.stateAt = this.time;
    p.speed = Math.min(p.speed, 120);
    p.throttle = 0;
    this.announce(
      this.legIndex + 1 < LEGS.length ? 'LEG COMPLETE!' : 'ROUTE COMPLETE!',
      `+${SCORES.legComplete} delivery  +${landingBonus} soft landing  +${timeBonus} time`,
      COLORS.hudGreen,
    );
    this.sound.chime();
  }

  crash() {
    const p = this.plane;
    if (p.heat >= 100 && p.damage >= 100) this.crashCause = 'ENGINE FIRE — you cooked her';
    else if (p.damage >= 100) this.crashCause = 'WING FAILURE — too much damage';
    else this.crashCause = 'INTO THE ROCK — the canyon always wins';
    p.y = this.canyon.floorAt(p.x) - 18;
    p.pitch = 0.45;
    p.speed = 0;
    p.throttle = 0;
    this.state = 'crashed';
    this.stateAt = this.time;
    this.burst(p.x, p.y - 10, '#ff8c42', 26, 260);
    this.burst(p.x, p.y - 10, '#5a5a5a', 20, 180);
    this.sound.crash();
    this.sound.update(0, 0, false);
  }

  // -- render ---------------------------------------------------------------

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1280, 720);
    drawScene(ctx, this);
    if (this.state === 'flying' || this.state === 'legdone' || this.state === 'paused') {
      drawHUD(ctx, this);
    }
    if (this.state === 'title') this.renderTitle(ctx);
    if (this.state === 'crashed') this.renderEnd(ctx, 'CRASHED', this.crashCause);
    if (this.state === 'victory') {
      this.renderEnd(ctx, 'ROUTE COMPLETE!', `All three legs delivered — ${this.mail} rings, ${this.score} points`);
    }
    if (this.state === 'paused') {
      ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = COLORS.hudCream;
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('P to resume · M to mute', VIEW_W / 2, VIEW_H / 2 + 40);
      ctx.textAlign = 'left';
    }
  }

  renderTitle(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 16, 10, 0.34)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudCream;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 16;
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('CANYON COURIER', VIEW_W / 2, 250);
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillStyle = COLORS.hudAmber;
    ctx.fillText('A 1930s mail run through the slot canyons', VIEW_W / 2, 296);
    ctx.shadowBlur = 0;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudCream;
    ctx.fillText('Thread the golden rings · Mind fuel and heat · Land soft on the dirt strip', VIEW_W / 2, 360);
    ctx.fillText('W/S pitch · A/D throttle · mouse steers, click for full throttle · P pause · M mute', VIEW_W / 2, 394);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = Math.sin(this.time * 4) > -0.2 ? COLORS.hudAmber : COLORS.hudCream;
    ctx.fillText('PRESS ENTER TO FLY', VIEW_W / 2, 470);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  renderEnd(ctx, title, sub) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = title === 'CRASHED' ? COLORS.hudRed : COLORS.hudGreen;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(title, VIEW_W / 2, 300);
    ctx.fillStyle = COLORS.hudCream;
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 350);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`SCORE ${this.score} · MAIL ${this.mail} rings`, VIEW_W / 2, 400);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = Math.sin(this.time * 4) > -0.2 ? COLORS.hudAmber : COLORS.hudCream;
    ctx.fillText('PRESS ENTER TO FLY AGAIN', VIEW_W / 2, 470);
    ctx.textAlign = 'left';
  }

  // -- main loop ------------------------------------------------------------

  start() {
    const step = (t) => {
      const dt = Math.min(0.033, Math.max(0, (t - this.last) / 1000 || 0.016));
      this.last = t;
      if (!this.frozen) this.update(dt);
      this.render();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
