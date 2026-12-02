// The rules of Glowmoth: spawning, movement, collisions, scoring, waves and
// lives. No drawing happens here; the renderer reads `world.state`.

import { BAT, FIELD, LIVES, MOTH, ORB, POOL, WAVE } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_BANISH = 16;
export const EVENT_DASH = 32;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    moth: { x: 0, y: 0, facing: 0, flap: 0, dashTime: 0, dashCooldown: 0, dashX: 1, dashY: 0, invuln: 0, moving: false },
    orbs: [],
    bats: [],
    particles: [],
    popups: [],
    flowers: [],
    fireflies: [],
    score: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    wave: 1,
    waveTimer: 0,
    waveBanner: 0,
    time: 0,
    orbsCollected: 0,
    batsBanished: 0,
  };
  for (let i = 0; i < POOL.orbs; i += 1) state.orbs.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, phase: 0, age: 0 });
  for (let i = 0; i < POOL.bats; i += 1) state.bats.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, phase: 0, speed: 0 });
  for (let i = 0; i < POOL.particles; i += 1) state.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  for (let i = 0; i < 24; i += 1) state.popups.push({ active: false, x: 0, y: 0, life: 0, maxLife: 1, text: '', color: '#ffffff' });
  let orbTimer = 0;
  let batTimer = 0;

  /** A short floating label (a score, a warning) that rises and fades where it happened. */
  function popup(x, y, text, color) {
    for (const p of state.popups) {
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.life = 0.9;
      p.maxLife = 0.9;
      p.text = text;
      p.color = color;
      return;
    }
  }

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (let i = 0; i < state.particles.length && made < count; i += 1) {
      const p = state.particles[i];
      if (p.active) continue;
      const angle = random.next() * Math.PI * 2;
      const power = speed * (0.4 + random.next() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * power;
      p.vy = Math.sin(angle) * power;
      p.life = 0.5 + random.next() * 0.5;
      p.maxLife = p.life;
      p.size = 2 + random.next() * 3;
      p.color = color;
      made += 1;
    }
  }

  function reset() {
    const moth = state.moth;
    moth.x = FIELD.width / 2;
    moth.y = FIELD.height / 2 + 60;
    moth.facing = -Math.PI / 2;
    moth.flap = 0;
    moth.dashTime = 0;
    moth.dashCooldown = 0;
    moth.invuln = 0;
    moth.moving = false;
    for (const orb of state.orbs) orb.active = false;
    for (const bat of state.bats) bat.active = false;
    for (const p of state.particles) p.active = false;
    for (const p of state.popups) p.active = false;
    state.flowers = [];
    for (let i = 0; i < POOL.flowers; i += 1) {
      state.flowers.push({
        x: 40 + random.next() * (FIELD.width - 80),
        y: FIELD.height - 24 - random.next() * 46,
        height: 26 + random.next() * 30,
        phase: random.next() * Math.PI * 2,
        petal: random.pick(['#ff8fb3', '#c9a7ff', '#8fd8ff', '#ffd76a']),
      });
    }
    state.fireflies = [];
    for (let i = 0; i < POOL.fireflies; i += 1) {
      state.fireflies.push({
        x: random.next() * FIELD.width,
        y: random.next() * FIELD.height,
        phase: random.next() * Math.PI * 2,
        speed: 0.4 + random.next() * 0.8,
      });
    }
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.waveTimer = 0;
    state.waveBanner = 0;
    state.time = 0;
    state.orbsCollected = 0;
    state.batsBanished = 0;
    orbTimer = 0.4;
    batTimer = 2.5;
    for (let i = 0; i < 5; i += 1) spawnOrb();
  }

  function spawnOrb() {
    for (const orb of state.orbs) {
      if (orb.active) continue;
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 8; tries += 1) {
        x = 50 + random.next() * (FIELD.width - 100);
        y = 80 + random.next() * (FIELD.height - 170);
        if (distance(x, y, state.moth.x, state.moth.y) > 150) break;
      }
      orb.active = true;
      orb.x = x;
      orb.y = y;
      orb.vx = random.range(-ORB.drift, ORB.drift);
      orb.vy = random.range(-ORB.drift, ORB.drift);
      orb.phase = random.next() * Math.PI * 2;
      orb.age = 0;
      return;
    }
  }

  function aliveOrbs() {
    let count = 0;
    for (const orb of state.orbs) if (orb.active) count += 1;
    return count;
  }

  function aliveBats() {
    let count = 0;
    for (const bat of state.bats) if (bat.active) count += 1;
    return count;
  }

  function spawnBat() {
    for (const bat of state.bats) {
      if (bat.active) continue;
      const edge = random.next();
      if (edge < 0.5) {
        bat.x = random.next() * FIELD.width;
        bat.y = -30;
      } else if (edge < 0.75) {
        bat.x = -30;
        bat.y = random.next() * FIELD.height * 0.6;
      } else {
        bat.x = FIELD.width + 30;
        bat.y = random.next() * FIELD.height * 0.6;
      }
      bat.vx = 0;
      bat.vy = 0;
      bat.phase = random.next() * Math.PI * 2;
      bat.speed = BAT.speed + BAT.speedPerWave * (state.wave - 1);
      bat.active = true;
      return;
    }
  }

  function collectOrb(orb) {
    orb.active = false;
    state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, ORB.maxCombo) : 1;
    state.comboTimer = ORB.comboWindow;
    const gained = ORB.points * state.combo;
    state.score += gained;
    state.orbsCollected += 1;
    burst(orb.x, orb.y, '#ffcf4d', 10, 130);
    popup(orb.x, orb.y - 16, `+${gained}`, state.combo >= 3 ? '#ffd76a' : '#fff3c4');
    return EVENT_PICKUP;
  }

  function banishBat(bat) {
    bat.active = false;
    state.score += BAT.banishPoints;
    state.batsBanished += 1;
    burst(bat.x, bat.y, '#b8a7ff', 14, 180);
    popup(bat.x, bat.y - 18, `+${BAT.banishPoints} BANISHED`, '#c9a7ff');
    return EVENT_BANISH;
  }

  function hitByBat(bat) {
    bat.active = false;
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    const moth = state.moth;
    moth.invuln = MOTH.invulnerable;
    const away = Math.atan2(moth.y - bat.y, moth.x - bat.x);
    moth.x = Math.min(FIELD.width - MOTH.radius, Math.max(MOTH.radius, moth.x + Math.cos(away) * 52));
    moth.y = Math.min(FIELD.height - MOTH.radius, Math.max(MOTH.radius, moth.y + Math.sin(away) * 52));
    burst(moth.x, moth.y, '#ff4d6d', 16, 200);
    popup(moth.x, moth.y - 26, state.lives > 0 ? 'LANTERN OUT!' : 'LAST LANTERN OUT!', '#ff4d6d');
    return state.lives <= 0 ? EVENT_HIT | EVENT_OVER : EVENT_HIT;
  }

  /**
   * Advance the world by `dt` seconds. `move` is {x, y, dash}: the wanted
   * direction (unit vector, or 0,0) and whether a dash was just pressed.
   * In `ambient` mode (the title screen) the moth wanders on its own, orbs
   * drift in and no bats spawn. Returns a bitmask of EVENT_* flags.
   */
  function step(dt, move, ambient) {
    let events = 0;
    state.time += dt;
    const moth = state.moth;

    if (!ambient) {
      state.waveTimer += dt;
      if (state.waveTimer >= WAVE.seconds && state.wave < WAVE.max) {
        state.wave += 1;
        state.waveTimer = 0;
        state.waveBanner = WAVE.banner;
        events |= EVENT_WAVE;
      }
    }
    state.waveBanner = Math.max(0, state.waveBanner - dt);

    // The dash: a short burst along the current move direction (or the way the
    // moth already faces), with a cooldown and a flash of invulnerability.
    if (move.dash && moth.dashCooldown <= 0 && moth.dashTime <= 0 && !ambient) {
      const hasDirection = move.x !== 0 || move.y !== 0;
      moth.dashX = hasDirection ? move.x : Math.cos(moth.facing);
      moth.dashY = hasDirection ? move.y : Math.sin(moth.facing);
      moth.dashTime = MOTH.dashTime;
      moth.dashCooldown = MOTH.dashCooldown;
      events |= EVENT_DASH;
    }
    moth.dashTime = Math.max(0, moth.dashTime - dt);
    moth.dashCooldown = Math.max(0, moth.dashCooldown - dt);
    moth.invuln = Math.max(0, moth.invuln - dt);

    let direction = move;
    if (ambient) {
      const targetX = FIELD.width / 2 + Math.cos(state.time * 0.24) * 300;
      const targetY = FIELD.height / 2 + Math.sin(state.time * 0.37) * 130;
      const dx = targetX - moth.x;
      const dy = targetY - moth.y;
      const length = Math.hypot(dx, dy) || 1;
      direction = { x: dx / length, y: dy / length, dash: false };
    }
    const speed = moth.dashTime > 0 ? MOTH.dashSpeed : MOTH.speed;
    const vx = (moth.dashTime > 0 ? moth.dashX : direction.x) * speed;
    const vy = (moth.dashTime > 0 ? moth.dashY : direction.y) * speed;
    moth.x = Math.min(FIELD.width - MOTH.radius, Math.max(MOTH.radius, moth.x + vx * dt));
    moth.y = Math.min(FIELD.height - MOTH.radius, Math.max(MOTH.radius, moth.y + vy * dt));
    moth.moving = vx !== 0 || vy !== 0;
    if (moth.moving) moth.facing = Math.atan2(vy, vx);
    moth.flap += dt * (moth.moving ? 16 : 7);

    // Pollen orbs drift in slowly and bob.
    orbTimer -= dt;
    if (orbTimer <= 0) {
      if (aliveOrbs() < ORB.maxAlive) spawnOrb();
      orbTimer = ORB.interval + random.next() * ORB.intervalJitter;
    }
    for (const orb of state.orbs) {
      if (!orb.active) continue;
      orb.age += dt;
      orb.phase += dt * 2;
      orb.x += (orb.vx + Math.sin(orb.phase) * 8) * dt;
      orb.y += (orb.vy + Math.cos(orb.phase * 0.8) * 8) * dt;
      if (orb.x < 20 || orb.x > FIELD.width - 20) orb.vx *= -1;
      if (orb.y < 60 || orb.y > FIELD.height - 40) orb.vy *= -1;
      if (!ambient && distance(orb.x, orb.y, moth.x, moth.y) < MOTH.radius + ORB.radius) {
        events |= collectOrb(orb);
      }
    }

    // Thorn-bats hunt the moth, wobbling as they close in.
    if (!ambient) {
      batTimer -= dt;
      if (batTimer <= 0) {
        if (aliveBats() < Math.min(BAT.maxAlive, 3 + state.wave)) spawnBat();
        const interval = Math.max(BAT.minInterval, BAT.interval * Math.pow(BAT.intervalScale, state.wave - 1));
        batTimer = interval * (0.7 + random.next() * 0.6);
      }
    }
    for (const bat of state.bats) {
      if (!bat.active) continue;
      bat.phase += dt * BAT.wobble;
      const dx = moth.x - bat.x;
      const dy = moth.y - bat.y;
      const length = Math.hypot(dx, dy) || 1;
      const wobbleX = Math.cos(bat.phase) * 0.45;
      const wobbleY = Math.sin(bat.phase * 1.3) * 0.45;
      let steerX = dx / length + wobbleX;
      let steerY = dy / length + wobbleY;
      const steerLength = Math.hypot(steerX, steerY) || 1;
      steerX /= steerLength;
      steerY /= steerLength;
      bat.vx = steerX * bat.speed;
      bat.vy = steerY * bat.speed;
      bat.x += bat.vx * dt;
      bat.y += bat.vy * dt;
      if (bat.x < -90 || bat.x > FIELD.width + 90 || bat.y < -90 || bat.y > FIELD.height + 90) {
        bat.active = false;
        continue;
      }
      if (ambient) continue;
      const touch = distance(bat.x, bat.y, moth.x, moth.y);
      if (moth.dashTime > 0 && touch < MOTH.radius + BAT.radius + 8) {
        events |= banishBat(bat);
      } else if (moth.invuln <= 0 && touch < MOTH.radius + BAT.radius - 4) {
        events |= hitByBat(bat);
        if (events & EVENT_OVER) break;
      }
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    for (const p of state.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
    }
    for (const p of state.popups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.y -= 36 * dt;
    }
    for (const fly of state.fireflies) {
      fly.phase += dt * fly.speed;
      fly.x += Math.sin(fly.phase * 0.7) * 12 * dt;
      fly.y += Math.cos(fly.phase * 0.9) * 9 * dt;
    }
    return events;
  }

  return { state, reset, step, burst };
}
