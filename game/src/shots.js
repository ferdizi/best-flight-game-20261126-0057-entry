// Canyon Courier — deterministic screenshot states. The screenshots an entry
// hands in must be real renders of the game's own code, so each one is a
// frozen moment of a real leg: ?shot=start shows the title, ?shot=play the
// canyon with a ring ahead, ?shot=landing the strip approach, ?shot=end the
// leg-complete banner. The game runs but never advances in these states, so
// every capture of the same shot looks the same.

import { COLORS, PLANE_SCREEN_X } from './config.js';

export function applyShot(game, params) {
  const shot = params.get('shot') || 'play';
  game.frozen = true;
  game.time = 14.5;

  if (shot === 'start') {
    game.startLeg(0, true);
    game.state = 'title';
    game.plane.x = 640;
    // Low in the channel, under the title block, so the plane stays visible.
    game.plane.y = game.canyon.floorAt(640) - 95;
    game.plane.pitch = 0.06;
    game.plane.speed = 200;
    game.plane.throttle = 0.6;
    game.camX = 260;
    game.camY = 0;
    return;
  }

  if (shot === 'landing') {
    game.startLeg(0, true);
    game.state = 'flying';
    game.score = 2350;
    for (const r of game.rings) {
      r.passed = true;
      r.flash = 0;
    }
    game.mail = game.rings.length;
    game.plane.x = game.canyon.stripX - 520;
    game.plane.y = game.canyon.stripY - 132;
    game.plane.pitch = -0.08;
    game.plane.speed = 205;
    game.plane.throttle = 0.48;
    game.plane.fuel = 61;
    game.plane.heat = 42;
    game.plane.gearDown = true;
    game.camX = Math.max(0, game.plane.x - PLANE_SCREEN_X);
    game.camY = 30;
    game.announce('FINAL — GEAR DOWN', 'Bring her in slow and level', COLORS.hudAmber);
    // Frozen time never advances, so age the banner into full view.
    for (const m of game.messages) m.at = game.time - 0.6;
    return;
  }

  if (shot === 'end') {
    game.startLeg(0, true);
    game.state = 'legdone';
    game.stateAt = game.time;
    game.score = 2610;
    for (const r of game.rings) {
      r.passed = true;
      r.flash = 0;
    }
    game.mail = game.rings.length;
    game.plane.x = game.canyon.stripX + 130;
    game.plane.y = game.canyon.stripY - 20;
    game.plane.pitch = 0;
    game.plane.speed = 0;
    game.plane.throttle = 0;
    game.plane.fuel = 58;
    game.plane.gearDown = true;
    game.camX = Math.max(0, game.plane.x - PLANE_SCREEN_X);
    game.camY = 30;
    game.announce('LEG COMPLETE!', '+500 delivery  +240 soft landing  +180 time', COLORS.hudGreen);
    // Frozen time never advances, so age the banner into full view.
    for (const m of game.messages) m.at = game.time - 0.6;
    return;
  }

  // Default: play — mid-flight, the third ring dead ahead, canyon walls
  // above and below, HUD lit. The cover shot.
  game.startLeg(0, true);
  game.state = 'flying';
  game.score = 700;
  game.rings[0].passed = true;
  game.rings[1].passed = true;
  game.rings[2].flash = 0.6;
  game.mail = 2;
  const ring = game.rings[2];
  game.plane.x = ring.x - 300;
  game.plane.y = ring.y - 6;
  game.plane.pitch = 0.1;
  game.plane.speed = 232;
  game.plane.throttle = 0.72;
  game.plane.fuel = 78;
  game.plane.heat = 55;
  game.camX = Math.max(0, game.plane.x - PLANE_SCREEN_X);
  game.camY = Math.min(130, Math.max(-60, game.plane.y - 360));
}
