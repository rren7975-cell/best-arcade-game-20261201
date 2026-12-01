// Starlight Salvage — the simulation: one salvage skiff, drifting cores, and the
// hazards that guard them. Pure logic, no DOM: the renderer only reads `state`.
// Scoring pays for risk: cores chain a combo multiplier, near misses pay, and a
// well-timed dash smashes hazards instead of dodging them.

import {
  CORE, DASH, FIELD, HUNTER, LIVES, MINE, NEAR_MISS, PICKUP, PLAYER, POOL,
  SHARD, SPLITTER, WAVE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_PICKUP = 8;
export const EVENT_DASHKILL = 16;
export const EVENT_NEARMISS = 32;
export const EVENT_SHIELD = 64;
export const EVENT_OVERDRIVE = 128;
export const EVENT_DASH = 256;

export function waveQuota(wave) {
  return WAVE.coreQuotaBase + WAVE.coreQuotaPerWave * wave;
}

function edgePoint(random, player) {
  for (let tries = 0; tries < 12; tries += 1) {
    const side = random.int(0, 4);
    let x = 0;
    let y = 0;
    if (side === 0) { x = random.range(30, FIELD.width - 30); y = 24; }
    else if (side === 1) { x = random.range(30, FIELD.width - 30); y = FIELD.height - 24; }
    else if (side === 2) { x = 24; y = random.range(30, FIELD.height - 30); }
    else { x = FIELD.width - 24; y = random.range(30, FIELD.height - 30); }
    const dx = x - player.x;
    const dy = y - player.y;
    if (dx * dx + dy * dy > 200 * 200) return { x, y };
  }
  return { x: FIELD.width / 2, y: 24 };
}

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    wave: 1,
    coresNeeded: waveQuota(1),
    coresCollected: 0,
    coresTotal: 0,
    nearMisses: 0,
    dashKills: 0,
    over: false,
    banner: null,
    shake: 0,
    player: null,
    cores: [],
    mines: [],
    hunters: [],
    splitters: [],
    shards: [],
    pickups: [],
    particles: [],
    floaters: [],
    stars: [],
  };
  let spawn = null;

  function makeStars() {
    state.stars = [];
    for (let i = 0; i < 130; i += 1) {
      state.stars.push({
        x: random.range(0, FIELD.width),
        y: random.range(0, FIELD.height),
        z: random.range(0.25, 1),
        size: random.range(0.8, 2.2),
        tw: random.range(0, Math.PI * 2),
      });
    }
  }

  function resetSpawns() {
    spawn = {
      core: 0.4,
      mine: 1.6,
      hunter: 4.0,
      splitter: 6.0,
      shield: PICKUP.shieldInterval,
      overdrive: PICKUP.overdriveInterval,
    };
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.coresNeeded = waveQuota(1);
    state.coresCollected = 0;
    state.coresTotal = 0;
    state.nearMisses = 0;
    state.dashKills = 0;
    state.over = false;
    state.banner = { text: 'WAVE 1', sub: `Collect ${state.coresNeeded} cores to clear the wave`, time: WAVE.bannerSeconds };
    state.shake = 0;
    state.player = {
      x: FIELD.width / 2, y: FIELD.height * 0.62, vx: 0, vy: 0, angle: -Math.PI / 2,
      invuln: 0, dashTime: 0, dashCooldown: 0, dashCdMax: 1, dashX: 0, dashY: 0,
      shield: false, overdrive: 0,
    };
    state.cores = [];
    state.mines = [];
    state.hunters = [];
    state.splitters = [];
    state.shards = [];
    state.pickups = [];
    state.particles = [];
    state.floaters = [];
    makeStars();
    resetSpawns();
    for (let i = 0; i < 4; i += 1) spawnCore(true);
    for (let i = 0; i < 2; i += 1) spawnMine(true);
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL.particles) state.particles.shift();
      const a = random.angle();
      const s = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: random.range(0.35, 0.8), maxLife: 0.8,
        size: random.range(1.5, 4), color,
      });
    }
  }

  function floater(x, y, text, color) {
    if (state.floaters.length >= POOL.floaters) state.floaters.shift();
    state.floaters.push({ x, y, text, color, life: 1.1 });
  }

  function multiplier() {
    return Math.min(CORE.comboMax, Math.max(1, state.combo));
  }

  function addScore(base, x, y, label) {
    const points = base * multiplier() * (state.player.overdrive > 0 ? 2 : 1);
    state.score += points;
    if (x !== undefined) floater(x, y, `${label ? `${label} ` : ''}+${points}`, '#ffd76a');
    return points;
  }

  function spawnCore(anywhere) {
    if (state.cores.length >= CORE.maxAlive) return;
    const p = anywhere
      ? { x: random.range(60, FIELD.width - 60), y: random.range(60, FIELD.height - 60) }
      : edgePoint(random, state.player);
    state.cores.push({
      x: p.x, y: p.y,
      vx: random.range(-14, 14), vy: random.range(-10, 10),
      phase: random.angle(), spin: random.range(-1.2, 1.2),
    });
  }

  function spawnMine(anywhere) {
    const p = anywhere
      ? { x: random.range(60, FIELD.width - 60), y: random.range(60, FIELD.height - 60) }
      : edgePoint(random, state.player);
    const speed = MINE.speed + MINE.speedPerWave * (state.wave - 1);
    const a = random.angle();
    state.mines.push({
      x: p.x, y: p.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      spin: random.range(-2.4, 2.4), angle: random.angle(),
      counted: false,
    });
  }

  function spawnHunter() {
    const p = edgePoint(random, state.player);
    state.hunters.push({
      x: p.x, y: p.y, vx: 0, vy: 0,
      angle: 0, counted: false,
    });
  }

  function spawnSplitter() {
    const p = edgePoint(random, state.player);
    const speed = SPLITTER.speed + SPLITTER.speedPerWave * (state.wave - 1);
    const a = random.angle();
    state.splitters.push({
      x: p.x, y: p.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      spin: random.range(-1, 1), angle: random.angle(),
      counted: false,
    });
  }

  function spawnShard(x, y) {
    const a = random.angle();
    state.shards.push({
      x, y,
      vx: Math.cos(a) * SHARD.speed, vy: Math.sin(a) * SHARD.speed,
      angle: random.angle(), spin: random.range(-4, 4),
      counted: false,
    });
  }

  function spawnPickup(kind) {
    const p = edgePoint(random, state.player);
    state.pickups.push({
      x: p.x, y: p.y, kind,
      phase: random.angle(),
    });
  }

  function destroyHazard(list, index, points, label) {
    const h = list[index];
    burst(h.x, h.y, label === 'HUNTER' ? '#ff5ee1' : '#ff4d5e', 16, 260);
    list.splice(index, 1);
    state.dashKills += 1;
    addScore(points, h.x, h.y, label);
    return EVENT_DASHKILL;
  }

  function hitPlayer(hazard, list, index) {
    const p = state.player;
    if (p.invuln > 0 || state.over) return 0;
    if (p.shield) {
      p.shield = false;
      burst(hazard.x, hazard.y, '#59ffa0', 18, 280);
      floater(p.x, p.y - 28, 'SHIELD SAVED YOU', '#59ffa0');
      list.splice(index, 1);
      return EVENT_SHIELD;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    p.invuln = PLAYER.invulnAfterHit;
    state.shake = 14;
    burst(p.x, p.y, '#ff4d5e', 26, 340);
    burst(hazard.x, hazard.y, '#ff4d5e', 14, 240);
    floater(p.x, p.y - 30, 'HULL BREACH!', '#ff5d6c');
    list.splice(index, 1);
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, mx, my, dashPressed, attract) {
    let events = 0;
    state.time += dt;
    const p = state.player;
    if (state.banner) {
      state.banner.time -= dt;
      if (state.banner.time <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (p.overdrive > 0) p.overdrive -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;

    // --- Steering ---
    const moving = mx !== 0 || my !== 0;
    if (attract) {
      // Title-screen drift: slow lazy circles, no input.
      const a = state.time * 0.35;
      p.vx = Math.cos(a) * 90;
      p.vy = Math.sin(a * 0.8) * 70;
      p.angle = Math.atan2(p.vy, p.vx);
    } else if (p.dashTime > 0) {
      p.dashTime -= dt;
      p.vx = p.dashX * DASH.speed;
      p.vy = p.dashY * DASH.speed;
      p.angle = Math.atan2(p.dashY, p.dashX);
    } else if (moving) {
      p.vx += mx * PLAYER.accel * dt;
      p.vy += my * PLAYER.accel * dt;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }
      p.angle = Math.atan2(p.vy, p.vx);
    } else {
      const decay = Math.max(0, 1 - PLAYER.drag * dt);
      p.vx *= decay;
      p.vy *= decay;
    }

    if (!attract && dashPressed && p.dashCooldown <= 0 && p.dashTime <= 0) {
      const dx = moving ? mx : Math.cos(p.angle);
      const dy = moving ? my : Math.sin(p.angle);
      p.dashX = dx;
      p.dashY = dy;
      p.dashTime = DASH.time;
      p.dashCooldown = p.overdrive > 0 ? DASH.cooldownOverdrive : DASH.cooldown;
      p.dashCdMax = p.dashCooldown;
      p.invuln = Math.max(p.invuln, PLAYER.invulnAfterDash);
      burst(p.x, p.y, '#4de8ff', 10, 200);
      events |= EVENT_DASH; // the dash itself, so main.js can play its sound
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < PLAYER.radius) { p.x = PLAYER.radius; p.vx = Math.abs(p.vx) * 0.4; }
    if (p.x > FIELD.width - PLAYER.radius) { p.x = FIELD.width - PLAYER.radius; p.vx = -Math.abs(p.vx) * 0.4; }
    if (p.y < PLAYER.radius) { p.y = PLAYER.radius; p.vy = Math.abs(p.vy) * 0.4; }
    if (p.y > FIELD.height - PLAYER.radius) { p.y = FIELD.height - PLAYER.radius; p.vy = -Math.abs(p.vy) * 0.4; }

    // --- Spawning ---
    if (!attract && !state.over) {
      spawn.core -= dt;
      if (spawn.core <= 0) { spawnCore(false); spawn.core = CORE.spawnInterval; }
      const mineInterval = Math.max(MINE.minInterval, MINE.spawnInterval * Math.pow(MINE.intervalScale, state.wave - 1));
      spawn.mine -= dt;
      if (spawn.mine <= 0) { spawnMine(false); spawn.mine = mineInterval; }
      if (state.wave >= HUNTER.firstWave) {
        const hi = Math.max(HUNTER.minInterval, HUNTER.spawnInterval * Math.pow(HUNTER.intervalScale, state.wave - HUNTER.firstWave));
        spawn.hunter -= dt;
        if (spawn.hunter <= 0) { spawnHunter(); spawn.hunter = hi; }
      }
      if (state.wave >= SPLITTER.firstWave) {
        const si = Math.max(SPLITTER.minInterval, SPLITTER.spawnInterval * Math.pow(SPLITTER.intervalScale, state.wave - SPLITTER.firstWave));
        spawn.splitter -= dt;
        if (spawn.splitter <= 0) { spawnSplitter(); spawn.splitter = si; }
      }
      spawn.shield -= dt;
      if (spawn.shield <= 0) { spawnPickup('shield'); spawn.shield = PICKUP.shieldInterval; }
      if (state.wave >= PICKUP.overdriveFirstWave) {
        spawn.overdrive -= dt;
        if (spawn.overdrive <= 0) { spawnPickup('overdrive'); spawn.overdrive = PICKUP.overdriveInterval; }
      }
    } else if (attract) {
      spawn.core -= dt;
      if (spawn.core <= 0) { spawnCore(true); spawn.core = 2.2; }
      spawn.mine -= dt;
      if (spawn.mine <= 0 && state.mines.length < 3) { spawnMine(true); spawn.mine = 3.0; }
    }

    // --- Entity motion ---
    for (const c of state.cores) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.phase += dt;
      if (c.x < 20 || c.x > FIELD.width - 20) c.vx *= -1;
      if (c.y < 20 || c.y > FIELD.height - 20) c.vy *= -1;
    }
    for (const m of state.mines) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.angle += m.spin * dt;
      if (m.x < MINE.radius || m.x > FIELD.width - MINE.radius) m.vx *= -1;
      if (m.y < MINE.radius || m.y > FIELD.height - MINE.radius) m.vy *= -1;
    }
    const hunterAccel = HUNTER.accel + HUNTER.accelPerWave * (state.wave - HUNTER.firstWave);
    const hunterMax = HUNTER.maxSpeed + HUNTER.maxSpeedPerWave * (state.wave - HUNTER.firstWave);
    for (const h of state.hunters) {
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      h.vx += (dx / d) * hunterAccel * dt;
      h.vy += (dy / d) * hunterAccel * dt;
      const s = Math.hypot(h.vx, h.vy);
      if (s > hunterMax) { h.vx = (h.vx / s) * hunterMax; h.vy = (h.vy / s) * hunterMax; }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.angle = Math.atan2(h.vy, h.vx);
    }
    for (const s of state.splitters) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      if (s.x < SPLITTER.radius || s.x > FIELD.width - SPLITTER.radius) s.vx *= -1;
      if (s.y < SPLITTER.radius || s.y > FIELD.height - SPLITTER.radius) s.vy *= -1;
    }
    for (const s of state.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      if (s.x < 8 || s.x > FIELD.width - 8) s.vx *= -1;
      if (s.y < 8 || s.y > FIELD.height - 8) s.vy *= -1;
    }
    for (const u of state.pickups) u.phase += dt;

    // --- Collisions ---
    const dashing = p.dashTime > 0;
    const pr = PLAYER.radius;
    if (!attract && !state.over) {
      for (let i = state.cores.length - 1; i >= 0; i -= 1) {
        const c = state.cores[i];
        const dx = c.x - p.x;
        const dy = c.y - p.y;
        if (dx * dx + dy * dy < (pr + CORE.radius + 6) * (pr + CORE.radius + 6)) {
          state.cores.splice(i, 1);
          state.combo += 1;
          state.comboTimer = CORE.comboWindow;
          state.coresCollected += 1;
          state.coresTotal += 1;
          burst(c.x, c.y, '#ffc94d', 10, 180);
          addScore(CORE.points, c.x, c.y, state.combo >= 3 ? `x${multiplier()}` : '');
          events |= EVENT_PICKUP;
        }
      }
      for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
        const u = state.pickups[i];
        const dx = u.x - p.x;
        const dy = u.y - p.y;
        if (dx * dx + dy * dy < (pr + PICKUP.radius + 6) * (pr + PICKUP.radius + 6)) {
          state.pickups.splice(i, 1);
          if (u.kind === 'shield') {
            p.shield = true;
            floater(p.x, p.y - 28, 'SHIELD UP', '#59ffa0');
            burst(p.x, p.y, '#59ffa0', 14, 220);
            events |= EVENT_SHIELD;
          } else {
            p.overdrive = PICKUP.overdriveSeconds;
            floater(p.x, p.y - 28, 'OVERDRIVE x2!', '#b78cff');
            burst(p.x, p.y, '#b78cff', 18, 260);
            events |= EVENT_OVERDRIVE;
          }
        }
      }

      const hazardLists = [
        { list: state.mines, radius: MINE.radius, kill: DASH.killMine, label: 'MINE' },
        { list: state.hunters, radius: HUNTER.radius, kill: DASH.killHunter, label: 'HUNTER' },
        { list: state.splitters, radius: SPLITTER.radius, kill: DASH.killSplitter, label: 'ROCK' },
        { list: state.shards, radius: SHARD.radius, kill: DASH.killShard, label: 'SHARD' },
      ];
      for (const { list, radius, kill, label } of hazardLists) {
        for (let i = list.length - 1; i >= 0; i -= 1) {
          const h = list[i];
          const dx = h.x - p.x;
          const dy = h.y - p.y;
          const distSq = dx * dx + dy * dy;
          const touch = pr + radius;
          if (distSq < touch * touch) {
            if (dashing) {
              if (label === 'ROCK') {
                spawnShard(h.x, h.y);
                spawnShard(h.x, h.y);
              }
              events |= destroyHazard(list, i, kill, label);
            } else {
              events |= hitPlayer(h, list, i);
              if (state.over) break;
            }
          } else if (!h.counted && distSq < (touch + NEAR_MISS.distance) * (touch + NEAR_MISS.distance)) {
            h.counted = true;
            state.nearMisses += 1;
            addScore(NEAR_MISS.points, h.x, h.y - 18, 'NEAR MISS');
            events |= EVENT_NEARMISS;
          }
        }
        if (state.over) break;
      }
    }

    // --- Particles and floating texts ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }

    // --- Wave clear ---
    if (!attract && !state.over && state.coresCollected >= state.coresNeeded) {
      const bonus = WAVE.clearBonusPerWave * state.wave;
      state.score += bonus;
      state.wave += 1;
      state.coresCollected = 0;
      state.coresNeeded = waveQuota(state.wave);
      state.banner = {
        text: `WAVE ${state.wave}`,
        sub: `Wave bonus +${bonus} — collect ${state.coresNeeded} cores`,
        time: WAVE.bannerSeconds,
      };
      state.mines.length = 0;
      state.hunters.length = 0;
      state.shards.length = 0;
      resetSpawns();
      events |= EVENT_WAVE;
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
