// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (chase the nearest pollen orb, keep clear of bats, dash
// through a bat that gets too close), so the frame is what a short game really
// looks like and the same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
/** Just past the wave-4 start (60 s), so the frame catches the WAVE 4 banner mid-announcement. */
const WAVE_SECONDS = 61.2;
const END_LIMIT_SECONDS = 600;

/** Steer the moth: toward the nearest orb, away from any bat closer than 220px. */
function autopilot(state, canDash) {
  const moth = state.moth;
  let target = null;
  let nearest = Infinity;
  for (const orb of state.orbs) {
    if (!orb.active) continue;
    const d = Math.hypot(orb.x - moth.x, orb.y - moth.y);
    if (d < nearest) {
      nearest = d;
      target = orb;
    }
  }
  let x = 0;
  let y = 0;
  if (target) {
    const length = Math.hypot(target.x - moth.x, target.y - moth.y) || 1;
    x = (target.x - moth.x) / length;
    y = (target.y - moth.y) / length;
  }
  let dash = false;
  for (const bat of state.bats) {
    if (!bat.active) continue;
    const dx = moth.x - bat.x;
    const dy = moth.y - bat.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 220) {
      // Flee: push away from the bat, harder the closer it is.
      const push = (220 - d) / 220;
      x += (dx / d) * push * 2.2;
      y += (dy / d) * push * 2.2;
    }
    if (canDash && d < 110 && moth.dashCooldown <= 0) dash = true;
  }
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length, dash };
}

/** A hurried pilot for the end scene: it chases orbs and never dashes, so the bats catch it. */
function carelessPilot(state) {
  const moth = state.moth;
  let target = null;
  let nearest = Infinity;
  for (const orb of state.orbs) {
    if (!orb.active) continue;
    const d = Math.hypot(orb.x - moth.x, orb.y - moth.y);
    if (d < nearest) {
      nearest = d;
      target = orb;
    }
  }
  if (!target) return { x: 0, y: 0, dash: false };
  const length = Math.hypot(target.x - moth.x, target.y - moth.y) || 1;
  return { x: (target.x - moth.x) / length, y: (target.y - moth.y) / length, dash: false };
}

/**
 * The end scene's pilot in two acts: it plays properly (orbs, fleeing, and
 * dash-banishes — the only way to last) while the garden is young, then from
 * wave 4 it stops fleeing and the faster, thicker bats catch it — so the game
 * over shows a run that lasted.
 */
function doomedPilot(state) {
  if (state.wave < 4) return autopilot(state, true);
  return carelessPilot(state);
}

function playForward(world, seconds, pilot) {
  let events = 0;
  for (let index = 0; index < seconds / STEP; index += 1) {
    events = world.step(STEP, pilot(world.state), false);
    if (events & EVENT_OVER) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, (state) => autopilot(state, true));
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    playForward(world, WAVE_SECONDS, (state) => autopilot(state, true));
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  playForward(world, END_LIMIT_SECONDS, (state) => doomedPilot(state));
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
