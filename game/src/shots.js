// The screenshot scenes behind ?shot=start|play|end|escape. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot —
// jump when a fence, oven or knife is close ahead, crouch in the haystack when one is under
// the turkey, dash when the farmer gets too close — so the frame is what a real game looks
// like and the same seed always gives the same frame. The end scene's pilot reacts late, so
// it is caught, as a hurried player is; the escape scene's pilot plays well all the way to 1500 m.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_CORN, KIND_FALLING, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const LIMIT_SECONDS = 600;

const HAZARDS = new Set([KIND_FENCE, KIND_OVEN, KIND_KNIFE, KIND_FALLING]);

/** The nearest hazard ahead of the turkey, or null when the way is clear. A falling knife
 *  only counts once it has stuck in the ground (it is a ground knife by then). */
function nearestHazard(state) {
  const player = state.player;
  let nearest = null;
  for (const item of state.items) {
    if (!item.active || !HAZARDS.has(item.kind) || item.kind === KIND_FALLING) continue;
    if (item.x + item.width < player.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/** The haystack the turkey is standing on or just about to reach, if any. */
function nearbyHay(state) {
  const player = state.player;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_HAY) continue;
    if (item.x < player.x + player.width + 30 && item.x + item.width > player.x - 20) return item;
  }
  return null;
}

/**
 * One autopilot decision: { jump, dash, hiding }. `reaction` scales the ideal jump
 * distance (the scroll speed times the time to the jump's apex): a good pilot jumps at
 * the ideal moment, a hurried one reacts far too late.
 */
export function autopilot(state, reaction, useHay, useDash) {
  const player = state.player;
  const hazard = nearestHazard(state);
  // Jump so the turkey is at its apex just as the hazard slides underneath it, and
  // lands only after the hazard has fully passed (airtime must cover the pass-through).
  const ideal = state.speed * 0.45 + 10;
  const gapAhead = hazard !== null ? hazard.x - (player.x + player.width) : Infinity;
  // Hop again only when the turkey is low, coming down, and the hazard is right there —
  // never from high up, where a hop only stretches the fall into the next hazard.
  const jump = (player.onGround && hazard !== null && gapAhead < ideal * reaction)
    // Air jump: a last-moment hop when coming down onto a hazard that arrived late.
    || (!player.onGround && player.airJump && player.vy > 0 && player.y > 470 && hazard !== null && gapAhead < 130);
  if (jump) return { jump: true, dash: false, hiding: false };
  if (useHay && player.onGround && nearbyHay(state) !== null) return { jump: false, dash: false, hiding: true };
  if (useDash && state.gap < 35 && state.dashReady >= 1) return { jump: false, dash: true, hiding: false };
  return { jump: false, dash: false, hiding: false };
}

/**
 * Set `world` to the named scene (start, play, end or escape; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escape') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, dash: false, hiding: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escape') {
    for (let index = 0; index < LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, 1.0, true, true), false);
      if (events & EVENT_ESCAPED) break;
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.distance >= 1500 ? SCREEN_ESCAPED : SCREEN_OVER, best: world.state.score };
  }
  const limit = name === 'end' ? LIMIT_SECONDS : PLAY_SECONDS;
  const reaction = name === 'end' ? 0.3 : 1.0;
  const useHay = name !== 'end';
  const useDash = name !== 'end';
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, reaction, useHay, useDash), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0 || world.state.gap <= 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
