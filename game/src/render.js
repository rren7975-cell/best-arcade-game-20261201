// Starlight Salvage — every pixel: the starfield, the ships and hazards, the
// particles, and the HUD (score on top, lives in a corner, wave number, and the
// title / pause / game-over screens). Canvas 2D only, no image assets.

import { FIELD, FONT, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function glow(ctx, color, x, y, radius, alpha) {
  const [r, g, b] = hexToRgb(color);
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function polygon(ctx, x, y, radius, points, angle) {
  ctx.beginPath();
  for (let i = 0; i < points; i += 1) {
    const a = angle + (i / points) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(FIELD.width * dpr);
    canvas.height = Math.floor(FIELD.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.backdropTop);
    grad.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, fixed in place so the field reads the same every frame.
    glow(ctx, PALETTE.nebulaA, 240, 170, 260, 0.5);
    glow(ctx, PALETTE.nebulaB, 1060, 560, 300, 0.45);
    for (const s of state.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 0.9 + s.tw));
      ctx.globalAlpha = twinkle * s.z;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(state) {
    const p = state.player;
    const blink = p.invuln > 0 && Math.floor(state.time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    // Engine flame, flickering with speed.
    const speed = Math.hypot(p.vx, p.vy);
    const flame = 10 + Math.min(14, speed / 34) + Math.sin(state.time * 40) * 2;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = PALETTE.engine;
    ctx.beginPath();
    ctx.moveTo(-PLAYER.radius * 0.7, 5);
    ctx.lineTo(-PLAYER.radius * 0.7 - flame, 0);
    ctx.lineTo(-PLAYER.radius * 0.7, -5);
    ctx.closePath();
    ctx.fill();
    // The skiff: a dart with swept wings and a bright cockpit.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(PLAYER.radius + 4, 0);
    ctx.lineTo(-PLAYER.radius * 0.75, PLAYER.radius * 0.85);
    ctx.lineTo(-PLAYER.radius * 0.35, 0);
    ctx.lineTo(-PLAYER.radius * 0.75, -PLAYER.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.arc(3, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    if (p.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(state.time * 6);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (p.overdrive > 0) {
      glow(ctx, PALETTE.overdrive, p.x, p.y, 46, 0.5);
    }
  }

  function drawCores(state) {
    for (const c of state.cores) {
      const bob = Math.sin(c.phase * 2) * 2;
      const r = 11 + Math.sin(c.phase * 3) * 1.5;
      glow(ctx, PALETTE.coreGlow, c.x, c.y + bob, 30, 0.55);
      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.rotate(c.phase * c.spin * 0.4);
      ctx.fillStyle = PALETTE.core;
      polygon(ctx, 0, 0, r, 6, 0);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      polygon(ctx, 0, 0, r * 0.45, 6, 0.3);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawMines(state) {
    for (const m of state.mines) {
      glow(ctx, PALETTE.mine, m.x, m.y, 34, 0.4);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.fillStyle = PALETTE.mine;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.12) * 12, Math.sin(a - 0.12) * 12);
        ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
        ctx.lineTo(Math.cos(a + 0.12) * 12, Math.sin(a + 0.12) * 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c0a12';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHunters(state) {
    for (const h of state.hunters) {
      glow(ctx, PALETTE.hunter, h.x, h.y, 32, 0.4);
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.angle);
      ctx.fillStyle = PALETTE.hunter;
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.lineTo(-10, 11);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, -11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b001f';
      ctx.beginPath();
      ctx.arc(6, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSplitters(state) {
    for (const s of state.splitters) {
      glow(ctx, PALETTE.splitter, s.x, s.y, 52, 0.35);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = PALETTE.splitter;
      polygon(ctx, 0, 0, 30, 7, 0.2);
      ctx.fill();
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(2, 4);
      ctx.lineTo(16, -6);
      ctx.stroke();
      ctx.fillStyle = '#ffd9a8';
      ctx.beginPath();
      ctx.arc(-8, 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShards(state) {
    for (const s of state.shards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = PALETTE.shard;
      polygon(ctx, 0, 0, 10, 3, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPickups(state) {
    for (const u of state.pickups) {
      const bob = Math.sin(u.phase * 2.4) * 3;
      const color = u.kind === 'shield' ? PALETTE.shield : PALETTE.overdrive;
      glow(ctx, color, u.x, u.y + bob, 30, 0.6);
      ctx.save();
      ctx.translate(u.x, u.y + bob);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(u.kind === 'shield' ? 'S' : 'x2', 0, 1);
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(state) {
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const p = state.player;
    // Score, big and centred at the top.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 12);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 50);
    // Wave number, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, 20, 16);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`CORES ${state.coresCollected}/${state.coresNeeded}`, 20, 42);
    // Lives as hull pips, top right corner.
    ctx.textAlign = 'right';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('HULL', FIELD.width - 20, 16);
    for (let i = 0; i < 3; i += 1) {
      const x = FIELD.width - 28 - i * 26;
      const y = 52;
      ctx.fillStyle = i < state.lives ? PALETTE.player : 'rgba(120,130,160,0.3)';
      ctx.beginPath();
      ctx.moveTo(x + 8, y - 6);
      ctx.lineTo(x - 7, y + 5);
      ctx.lineTo(x - 7, y - 5);
      ctx.closePath();
      ctx.fill();
    }
    // Combo meter under the score.
    if (state.combo >= 2) {
      const mult = Math.min(8, Math.max(1, state.combo));
      const w = 150;
      const frac = state.comboTimer / 3;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(FIELD.width / 2 - w / 2, 72, w, 6);
      ctx.fillStyle = PALETTE.banner;
      ctx.fillRect(FIELD.width / 2 - w / 2, 72, w * frac, 6);
      ctx.textAlign = 'center';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillStyle = PALETTE.banner;
      ctx.fillText(`COMBO x${mult}`, FIELD.width / 2, 82);
    }
    // Dash cooldown + overdrive, bottom left.
    const cd = p.dashCooldown > 0 ? 1 - p.dashCooldown / p.dashCdMax : 1;
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = cd >= 1 ? PALETTE.player : PALETTE.muted;
    ctx.fillText(cd >= 1 ? 'DASH READY [SPACE]' : 'DASH CHARGING', 20, FIELD.height - 26);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(20, FIELD.height - 16, 110, 5);
    ctx.fillStyle = PALETTE.player;
    ctx.fillRect(20, FIELD.height - 16, 110 * cd, 5);
    if (p.overdrive > 0) {
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.overdrive;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(`OVERDRIVE x2 — ${Math.ceil(p.overdrive)}s`, FIELD.width - 20, FIELD.height - 26);
    }
    if (p.shield) {
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.shield;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('SHIELD ACTIVE', FIELD.width - 20, FIELD.height - 48);
    }
  }

  function dim() {
    ctx.fillStyle = 'rgba(4,6,18,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function centreTitle(text, y, size, color) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(text, FIELD.width / 2, y);
  }

  function centreLine(text, y, size, color) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(text, FIELD.width / 2, y);
  }

  function drawTitle(state, best) {
    dim();
    centreTitle('STARLIGHT', 190, 74, PALETTE.player);
    centreTitle('SALVAGE', 268, 74, PALETTE.core);
    centreLine('Dodge the mines. Chain the cores. Dash through danger.', 340, 19, PALETTE.text);
    centreLine('WASD / ARROWS move   •   SPACE / CLICK dash (smashes hazards)', 384, 16, PALETTE.muted);
    centreLine('Hold the mouse button or drag to steer   •   P pause   •   M mute', 412, 16, PALETTE.muted);
    centreLine('Clear each wave by collecting its cores — near misses and dash kills pay extra.', 440, 16, PALETTE.muted);
    if (best > 0) centreLine(`BEST SCORE  ${best}`, 492, 18, PALETTE.banner);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    centreLine('PRESS SPACE OR CLICK TO START', 560, 22, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    dim();
    centreTitle('PAUSED', 330, 56, PALETTE.text);
    centreLine('Press P or Space to keep flying.', 400, 18, PALETTE.muted);
  }

  function drawOver(state, best, stats) {
    dim();
    centreTitle('GAME OVER', 210, 60, PALETTE.danger);
    centreLine('Your skiff broke apart in the debris field.', 272, 17, PALETTE.muted);
    centreTitle(`SCORE  ${state.score}`, 350, 44, PALETTE.text);
    if (state.score >= best && state.score > 0) {
      centreLine('NEW BEST SCORE!', 402, 20, PALETTE.banner);
    } else {
      centreLine(`BEST  ${best}`, 402, 18, PALETTE.muted);
    }
    centreLine(
      `Reached wave ${state.wave}  •  ${state.coresTotal} cores salvaged  •  ${state.nearMisses} near misses  •  ${state.dashKills} dash kills`,
      452, 16, PALETTE.text,
    );
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    centreLine('PRESS R OR ENTER TO FLY AGAIN', 530, 21, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const alpha = Math.min(1, state.banner.time * 2);
    ctx.globalAlpha = alpha;
    centreTitle(state.banner.text, 300, 52, PALETTE.banner);
    centreLine(state.banner.sub, 348, 17, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best, stats) {
    fit();
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(state);
    drawCores(state);
    drawPickups(state);
    drawMines(state);
    drawHunters(state);
    drawSplitters(state);
    drawShards(state);
    drawPlayer(state);
    drawParticles(state);
    drawFloaters(state);
    ctx.restore();
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_PLAY) drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best, stats);
  }

  return { draw };
}
