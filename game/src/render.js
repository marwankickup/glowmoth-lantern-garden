// Canvas drawing for Glowmoth: the garden, the moth, the bats and orbs, the HUD
// (score at the top, lantern lives in a corner, wave number) and the title,
// pause and game-over screens. Nothing here changes the world.

import { BAT, FIELD, FONT, MOTH, ORB, PALETTE, WAVE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = lcg(20261202);
  const stars = [];
  for (let i = 0; i < 70; i += 1) {
    stars.push({ x: rand() * FIELD.width, y: rand() * FIELD.height * 0.55, size: 0.6 + rand() * 1.6, twinkle: rand() * Math.PI * 2 });
  }
  // Fixed scenery, placed once: grass tufts scattered over the lower garden so
  // no part of the field reads as empty, and two ridge lines for depth.
  const tufts = [];
  for (let i = 0; i < 46; i += 1) {
    tufts.push({ x: 16 + rand() * (FIELD.width - 32), y: 300 + rand() * (FIELD.height - 330), height: 12 + rand() * 16, lean: rand() * 6 - 3 });
  }
  const ridgeFar = [];
  const ridgeNear = [];
  for (let x = 0; x <= FIELD.width; x += 64) {
    ridgeFar.push({ x, y: 566 + Math.sin(x * 0.011 + 1.7) * 16 + rand() * 6 });
    ridgeNear.push({ x, y: 618 + Math.sin(x * 0.008 + 0.4) * 13 + rand() * 6 });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function glowCircle(x, y, radius, color, alpha) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function ridgePath(points) {
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    ctx.lineTo(points[0].x, points[0].y);
    for (const point of points) ctx.lineTo(point.x, point.y);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
  }

  function drawGarden(state) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.gardenTop);
    gradient.addColorStop(0.7, PALETTE.gardenBottom);
    gradient.addColorStop(1, PALETTE.ground);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const twinkle = 0.35 + 0.3 * Math.sin(state.time * 1.4 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#cdd6ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // A pale moon, low over the garden's west side.
    glowCircle(168, 118, 74, PALETTE.moon, 0.20);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(168, 118, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 178, 140, 0.5)';
    ctx.beginPath();
    ctx.arc(158, 108, 6, 0, Math.PI * 2);
    ctx.arc(178, 128, 4.5, 0, Math.PI * 2);
    ctx.arc(172, 104, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Distant ridges behind the garden.
    ctx.fillStyle = PALETTE.ridgeFar;
    ridgePath(ridgeFar);
    ctx.fill();
    ctx.fillStyle = PALETTE.ridgeNear;
    ridgePath(ridgeNear);
    ctx.fill();
    // Grass tufts, swaying with the same breeze as the flowers.
    ctx.strokeStyle = PALETTE.grassBlade;
    ctx.lineWidth = 2;
    for (const tuft of tufts) {
      const sway = Math.sin(state.time * 1.1 + tuft.x * 0.05) * 2.5;
      ctx.beginPath();
      for (const blade of [-5, 0, 5]) {
        ctx.moveTo(tuft.x + blade, tuft.y);
        ctx.quadraticCurveTo(tuft.x + blade + tuft.lean, tuft.y - tuft.height * 0.6, tuft.x + blade + tuft.lean + sway, tuft.y - tuft.height);
      }
      ctx.stroke();
    }
    // Lantern flowers along the bottom of the garden, swaying gently.
    for (const flower of state.flowers) {
      const sway = Math.sin(state.time * 1.2 + flower.phase) * 4;
      const topX = flower.x + sway;
      const topY = flower.y - flower.height;
      ctx.strokeStyle = PALETTE.flowerStem;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(flower.x, flower.y + 8);
      ctx.quadraticCurveTo(flower.x + sway * 0.5, flower.y - flower.height * 0.5, topX, topY);
      ctx.stroke();
      glowCircle(topX, topY, 26, flower.petal, 0.35);
      ctx.fillStyle = flower.petal;
      for (let petal = 0; petal < 5; petal += 1) {
        const angle = (petal / 5) * Math.PI * 2 + flower.phase;
        ctx.beginPath();
        ctx.ellipse(topX + Math.cos(angle) * 7, topY + Math.sin(angle) * 7, 5, 3, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(topX, topY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Drifting fireflies.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fly of state.fireflies) {
      const alpha = 0.35 + 0.4 * Math.abs(Math.sin(fly.phase));
      glowCircle(fly.x, fly.y, 12, '#a8ffce', alpha);
      ctx.fillStyle = '#d8ffe9';
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOrb(orb) {
    const pulse = 1 + 0.12 * Math.sin(orb.phase * 2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glowCircle(orb.x, orb.y, ORB.radius * 3.2 * pulse, PALETTE.orb, 0.5);
    ctx.restore();
    ctx.fillStyle = PALETTE.orbCore;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, ORB.radius * 0.55 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.orb;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, ORB.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawBat(bat) {
    const flap = Math.sin(bat.phase * 9);
    // A dull red halo first: the threat must read at a glance, across the garden.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glowCircle(bat.x, bat.y, 56, 'rgba(255, 45, 85, 0.28)', 0.8);
    ctx.restore();
    ctx.save();
    ctx.translate(bat.x, bat.y);
    ctx.fillStyle = PALETTE.batWing;
    ctx.strokeStyle = PALETTE.batEdge;
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 6, 0);
      ctx.quadraticCurveTo(side * 26, -16 - flap * 10, side * 34, 4 + flap * 8);
      ctx.quadraticCurveTo(side * 18, 10, side * 6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.bat;
    ctx.beginPath();
    ctx.ellipse(0, 0, BAT.radius * 0.72, BAT.radius * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little horned ears.
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-14, -18);
    ctx.lineTo(-5, -11);
    ctx.moveTo(10, -8);
    ctx.lineTo(14, -18);
    ctx.lineTo(5, -11);
    ctx.fill();
    // Glowing red eyes.
    ctx.fillStyle = PALETTE.batEye;
    ctx.beginPath();
    ctx.arc(-6, -2, 3.8, 0, Math.PI * 2);
    ctx.arc(6, -2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMoth(moth) {
    const blink = moth.invuln > 0 && Math.floor(moth.invuln * 12) % 2 === 0;
    const flap = Math.sin(moth.flap);
    // The moth's light: an additive glow, unrotated.
    ctx.save();
    ctx.translate(moth.x, moth.y);
    ctx.globalCompositeOperation = 'lighter';
    glowCircle(0, 0, MOTH.glowRadius, 'rgba(255, 214, 106, 0.20)', moth.dashTime > 0 ? 1 : 0.75);
    ctx.restore();
    // The moth itself, rotated to face its travel direction, drawn a touch
    // larger than its collision circle so it reads as the hero of the frame.
    ctx.save();
    ctx.translate(moth.x, moth.y);
    ctx.rotate(moth.facing + Math.PI / 2);
    ctx.scale(1.18, 1.18);
    if (blink) ctx.globalAlpha = 0.35;
    // Wings, flapping.
    ctx.fillStyle = PALETTE.mothWing;
    for (const side of [-1, 1]) {
      const spread = 0.5 + flap * 0.28;
      ctx.save();
      ctx.rotate(side * spread);
      ctx.beginPath();
      ctx.ellipse(side * 13, -4, 13, 8, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(side * 10, 10, 9, 6, side * -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.moth;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a1f';
    ctx.beginPath();
    ctx.arc(0, -12, 5, 0, Math.PI * 2);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = PALETTE.moth;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -15);
    ctx.quadraticCurveTo(-8, -24, -12, -26);
    ctx.moveTo(3, -15);
    ctx.quadraticCurveTo(8, -24, 12, -26);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(state) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Floating score labels: what each pickup paid, rising and fading where it happened. */
  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.font = `800 19px ${FONT}`;
    for (const p of state.popups) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.6);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  /** The new-wave announcement: big in the centre, fading over its two seconds. */
  function drawWaveBanner(state) {
    if (state.waveBanner <= 0) return;
    const shown = 1 - state.waveBanner / WAVE.banner;
    const alpha = shown < 0.15 ? shown / 0.15 : state.waveBanner < 0.6 ? state.waveBanner / 0.6 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.textAlign = 'center';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = PALETTE.orb;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 210);
    ctx.font = `600 17px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('THE BATS GROW BOLDER', FIELD.width / 2, 242);
    ctx.restore();
  }

  function drawLantern(x, y, lit) {
    ctx.save();
    if (lit) {
      ctx.globalCompositeOperation = 'lighter';
      glowCircle(x, y, 22, PALETTE.moth, 0.55);
      ctx.restore();
      ctx.save();
    }
    ctx.fillStyle = lit ? PALETTE.moth : '#3a415c';
    roundRect(x - 9, y - 12, 18, 24, 4);
    ctx.fill();
    ctx.fillStyle = lit ? '#fff3c4' : '#565e7d';
    ctx.fillRect(x - 5, y - 7, 10, 14);
    ctx.fillStyle = lit ? PALETTE.moth : '#3a415c';
    ctx.fillRect(x - 11, y - 15, 22, 3);
    ctx.restore();
  }

  function drawHud(state) {
    // Top strip.
    const strip = ctx.createLinearGradient(0, 0, 0, 66);
    strip.addColorStop(0, 'rgba(7, 10, 24, 0.85)');
    strip.addColorStop(1, 'rgba(7, 10, 24, 0)');
    ctx.fillStyle = strip;
    ctx.fillRect(0, 0, FIELD.width, 66);
    // Lives: lanterns, top-left.
    for (let i = 0; i < 3; i += 1) drawLantern(36 + i * 34, 30, i < state.lives);
    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 34);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('S C O R E', FIELD.width / 2, 52);
    if (state.combo >= 2) {
      ctx.font = `700 17px ${FONT}`;
      ctx.fillStyle = PALETTE.orb;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 76);
      // The combo's remaining window as a draining bar: chain another orb
      // before it empties or the multiplier resets.
      const comboWidth = 120;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      roundRect(FIELD.width / 2 - comboWidth / 2, 84, comboWidth, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = PALETTE.orb;
      roundRect(FIELD.width / 2 - comboWidth / 2, 84, comboWidth * Math.max(0, state.comboTimer / ORB.comboWindow), 5, 2.5);
      ctx.fill();
    }
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 34);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${state.orbsCollected} ORBS  ·  ${state.batsBanished} BANISHED`, FIELD.width - 28, 52);
    // Dash cooldown, bottom-centre.
    const barWidth = 150;
    const barX = (FIELD.width - barWidth) / 2;
    const barY = FIELD.height - 26;
    const ready = state.moth.dashCooldown <= 0;
    const fraction = ready ? 1 : 1 - state.moth.dashCooldown / MOTH.dashCooldown;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRect(barX, barY, barWidth, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = ready ? PALETTE.moth : '#5a6a9e';
    roundRect(barX, barY, barWidth * fraction, 7, 3.5);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillStyle = ready ? PALETTE.moth : PALETTE.muted;
    ctx.fillText(ready ? 'DASH READY — SPACE / CLICK' : 'DASH RECHARGING', FIELD.width / 2, barY - 6);
  }

  function centerText(lines, y) {
    ctx.textAlign = 'center';
    for (const line of lines) {
      ctx.font = line.font;
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, FIELD.width / 2, y);
      y += line.gap;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(7, 10, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centerText([
      { text: 'GLOWMOTH', font: `800 84px ${FONT}`, color: PALETTE.moth, gap: 92 },
      { text: '— LANTERN GARDEN —', font: `600 20px ${FONT}`, color: PALETTE.text, gap: 56 },
      { text: 'Gather pollen lights. Chain them into combos.', font: `400 19px ${FONT}`, color: PALETTE.text, gap: 30 },
      { text: 'Dodge the thorn-bats — or dash straight through them.', font: `400 19px ${FONT}`, color: PALETTE.text, gap: 30 },
      { text: 'Move: WASD / arrows / mouse  ·  Dash: Space / click', font: `600 16px ${FONT}`, color: PALETTE.muted, gap: 58 },
      { text: 'PRESS SPACE OR CLICK TO FLY', font: `700 22px ${FONT}`, color: PALETTE.orb, gap: 40 },
    ], 218);
    if (best > 0) {
      ctx.font = `600 16px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'center';
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 560);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7, 10, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centerText([
      { text: 'PAUSED', font: `800 56px ${FONT}`, color: PALETTE.text, gap: 70 },
      { text: 'Press P to keep flying', font: `400 19px ${FONT}`, color: PALETTE.muted, gap: 30 },
    ], 330);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7, 10, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centerText([
      { text: 'THE LIGHT FADES', font: `800 62px ${FONT}`, color: PALETTE.danger, gap: 76 },
      { text: `FINAL SCORE  ${state.score}`, font: `700 30px ${FONT}`, color: PALETTE.text, gap: 48 },
      { text: `BEST  ${Math.max(best, state.score)}    ·    WAVE ${state.wave}    ·    ${state.orbsCollected} ORBS`, font: `600 17px ${FONT}`, color: PALETTE.muted, gap: 64 },
      { text: 'PRESS R TO FLY AGAIN', font: `700 22px ${FONT}`, color: PALETTE.orb, gap: 30 },
    ], 268);
  }

  /** Paint one frame: the garden, the moth and everything in it, the HUD, then the screen overlay. */
  function draw(state, screen, best) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawGarden(state);
    for (const orb of state.orbs) if (orb.active) drawOrb(orb);
    for (const bat of state.bats) if (bat.active) drawBat(bat);
    drawMoth(state.moth);
    drawParticles(state);
    drawPopups(state);
    // The dark closes in away from the moth's light.
    const darkness = ctx.createRadialGradient(state.moth.x, state.moth.y, MOTH.glowRadius * 0.55, state.moth.x, state.moth.y, MOTH.glowRadius * 2.4);
    darkness.addColorStop(0, 'rgba(7, 10, 24, 0)');
    darkness.addColorStop(1, 'rgba(7, 10, 24, 0.30)');
    ctx.fillStyle = darkness;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawHud(state);
    if (screen === SCREEN_PLAY) drawWaveBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
