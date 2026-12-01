// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (chase the nearest
// core, veer away from anything closing in, dash through a hazard when it is too
// close to dodge), so every frame is what a short game really looks like and the
// same seed always gives the same frame. The 'end' pilot is clumsy on purpose —
// no dash, short look-ahead — so it is caught out once the field speeds up,
// the way a hurried player is.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 62;
const END_LIMIT_SECONDS = 600;

/** Steer toward the nearest core, unless a hazard is closing in — then run. */
function autopilot(state, dashAllowed) {
  const p = state.player;
  let core = null;
  let coreDist = Infinity;
  for (const c of state.cores) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < coreDist) { coreDist = d; core = c; }
  }
  let threat = null;
  let threatDist = Infinity;
  const hazards = [...state.mines, ...state.hunters, ...state.splitters, ...state.shards];
  for (const h of hazards) {
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (d < threatDist) { threatDist = d; threat = h; }
  }
  let mx = 0;
  let my = 0;
  let dash = false;
  if (threat && threatDist < 120) {
    // Flee: straight away from the threat, with a sideways bias so we do not
    // get cornered against a wall.
    const dx = p.x - threat.x;
    const dy = p.y - threat.y;
    const len = Math.hypot(dx, dy) || 1;
    mx = dx / len;
    my = dy / len;
    if (p.x < 140) mx = Math.abs(mx);
    if (p.x > FIELD.width - 140) mx = -Math.abs(mx);
    if (p.y < 120) my = Math.abs(my);
    if (p.y > FIELD.height - 120) my = -Math.abs(my);
    if (dashAllowed && threatDist < 64 && p.dashCooldown <= 0) dash = true;
  } else if (core) {
    const dx = core.x - p.x;
    const dy = core.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    mx = dx / len;
    my = dy / len;
  }
  return { mx, my, dash };
}

/** A weaker pilot for the game-over scene: chases cores, never dashes, and only
 * notices a threat when it is nearly on top of the ship. */
function weakAutopilot(state) {
  const p = state.player;
  let core = null;
  let coreDist = Infinity;
  for (const c of state.cores) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < coreDist) { coreDist = d; core = c; }
  }
  let mx = 0;
  let my = 0;
  if (core) {
    const dx = core.x - p.x;
    const dy = core.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    mx = dx / len;
    my = dy / len;
  }
  let threat = null;
  let threatDist = Infinity;
  for (const h of [...state.mines, ...state.hunters]) {
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (d < threatDist) { threatDist = d; threat = h; }
  }
  if (threat && threatDist < 55) {
    const dx = p.x - threat.x;
    const dy = p.y - threat.y;
    const len = Math.hypot(dx, dy) || 1;
    mx = dx / len;
    my = dy / len;
  }
  return { mx, my, dash: false };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, 0, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? weakAutopilot : autopilot;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const { mx, my, dash } = pilot(world.state, name !== 'end');
    if (world.step(STEP, mx, my, dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
