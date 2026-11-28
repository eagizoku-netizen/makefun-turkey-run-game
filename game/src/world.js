// Gobble Getaway's rules and state, with no drawing and no browser in it: the turkey
// runs in place while the farm, barn and kitchen scroll past; the farmer closes in from
// behind, and the turkey jumps fences, ovens and knives, hides in haystacks, dashes, and
// grabs corn to stay ahead. step() advances one fixed step and returns what happened as
// bit flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FEATHER, FIELD, HAY, HAZARD, LIVES, PLAYER, POOL_SIZE, STAGES,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_OVEN = 1;
export const KIND_KNIFE = 2;
export const KIND_FALLING = 3;
export const KIND_HAY = 4;
export const KIND_CORN = 5;
export const KIND_FEATHER = 6;

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_DASH = 16;
export const EVENT_HIDDEN = 32;
export const EVENT_STAGE = 64;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, crouch: false, dashTime: 0, dashCooldown: 0, invulnerable: 0,
    hidden: false, runPhase: 0, airJump: false,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, speed: 0, passed: false });
  }
  const leaves = [];
  for (let index = 0; index < 24; index += 1) {
    leaves.push({
      x: random() * FIELD.width, y: random() * FIELD.height * 0.7,
      fall: 18 + random() * 26, sway: random() * Math.PI * 2, color: index % 3,
    });
  }
  const state = {
    player, items, leaves, score: 0, distance: 0, lives: LIVES, gap: FARMER.startGap,
    stage: 0, stageName: STAGES[0].name, elapsed: 0, spawnTimer: 1.2, speed: STAGES[0].speed, pxSinceHazard: 999,
    dashReady: 1, hiddenTime: 0,
  };

  function reset() {
    player.y = FIELD.groundY - PLAYER.height;
    player.height = PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.crouch = false;
    player.dashTime = 0;
    player.dashCooldown = 0;
    player.invulnerable = 0;
    player.hidden = false;
    player.runPhase = 0;
    player.airJump = false;
    for (const item of items) item.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.gap = FARMER.startGap;
    state.stage = 0;
    state.stageName = STAGES[0].name;
    state.elapsed = 0;
    state.spawnTimer = 1.2;
    state.speed = STAGES[0].speed;
    state.pxSinceHazard = 999;
    state.dashReady = 1;
    state.hiddenTime = 0;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function place(item, kind, x, y, width, height) {
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.y = y;
    item.width = width;
    item.height = height;
    item.speed = 0;
    item.passed = false;
  }

  function spawnHazard(kind) {
    const item = freeItem();
    if (item === null) return;
    const x = FIELD.width + 40;
    if (kind === KIND_FENCE) place(item, kind, x, FIELD.groundY - HAZARD.fence.height, HAZARD.fence.width, HAZARD.fence.height);
    else if (kind === KIND_OVEN) place(item, kind, x, FIELD.groundY - HAZARD.oven.height, HAZARD.oven.width, HAZARD.oven.height);
    else if (kind === KIND_KNIFE) place(item, kind, x, FIELD.groundY - HAZARD.knife.height, HAZARD.knife.width, HAZARD.knife.height);
    else if (kind === KIND_FALLING) {
      // Dropped ahead of the turkey: it sticks in the ground and becomes a knife to jump.
      place(item, kind, PLAYER.x + 420 + random() * 260, -HAZARD.fallingKnife.height, HAZARD.fallingKnife.width, HAZARD.fallingKnife.height);
      item.speed = HAZARD.fallingKnife.fallSpeed;
    } else if (kind === KIND_HAY) place(item, kind, x, FIELD.groundY - HAY.height, HAY.width, HAY.height);
  }

  function spawnPickup(kind) {
    const item = freeItem();
    if (item === null) return;
    const size = kind === KIND_CORN ? CORN.size : FEATHER.size;
    // Corn floats at jump height sometimes, so grabbing it is a choice, not a freebie.
    const high = random() < 0.4;
    const y = high ? FIELD.groundY - 170 - random() * 40 : FIELD.groundY - size - 6;
    place(item, kind, FIELD.width + 40 + random() * 120, y, size, size);
  }

  function spawnPattern() {
    const roll = random();
    const stage = state.stage;
    // Hazards keep a minimum separation (in pixels of travel) so one jump never has to
    // clear two hazards at once; when a hazard would spawn too close, corn spawns instead.
    const hazardAllowed = state.pxSinceHazard >= 380;
    const pickHazard = (kind) => {
      if (hazardAllowed) {
        spawnHazard(kind);
        state.pxSinceHazard = 0;
      } else {
        spawnPickup(KIND_CORN);
      }
    };
    if (stage === 0) {
      if (roll < 0.3) pickHazard(KIND_FENCE);
      else if (roll < 0.5) spawnHazard(KIND_HAY);
      else if (roll < 0.8) { spawnPickup(KIND_CORN); spawnPickup(KIND_CORN); }
      else if (roll < 0.9) pickHazard(KIND_KNIFE);
      else spawnPickup(KIND_FEATHER);
    } else if (stage === 1) {
      if (roll < 0.22) pickHazard(KIND_FENCE);
      else if (roll < 0.4) pickHazard(KIND_KNIFE);
      else if (roll < 0.52) pickHazard(KIND_FALLING);
      else if (roll < 0.7) spawnHazard(KIND_HAY);
      else if (roll < 0.9) { spawnPickup(KIND_CORN); spawnPickup(KIND_CORN); }
      else spawnPickup(KIND_FEATHER);
    } else {
      if (roll < 0.25) pickHazard(KIND_OVEN);
      else if (roll < 0.43) pickHazard(KIND_KNIFE);
      else if (roll < 0.58) pickHazard(KIND_FALLING);
      else if (roll < 0.7) pickHazard(KIND_FENCE);
      else if (roll < 0.8) spawnHazard(KIND_HAY);
      else if (roll < 0.92) { spawnPickup(KIND_CORN); spawnPickup(KIND_CORN); }
      else spawnPickup(KIND_FEATHER);
    }
  }

  function hazardCost(kind) {
    if (kind === KIND_FENCE) return HAZARD.fence.gapCost;
    if (kind === KIND_OVEN) return HAZARD.oven.gapCost;
    return HAZARD.knife.gapCost;
  }

  /**
   * One fixed step. `controls` is { jump, dash, hiding } (all false on the title screen,
   * where `harmless` makes things scroll past without touching the player or scoring).
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;
    const nextStage = state.distance < STAGES[0].until ? 0 : state.distance < STAGES[1].until ? 1 : 2;
    if (nextStage !== state.stage) {
      state.stage = nextStage;
      state.stageName = STAGES[nextStage].name;
      if (!harmless) events |= EVENT_STAGE;
    }
    const baseSpeed = STAGES[state.stage].speed;
    const dashing = player.dashTime > 0;
    state.speed = baseSpeed + (dashing ? 230 : 0);
    state.distance += (state.speed * dt) / 25;
    state.pxSinceHazard += state.speed * dt;
    state.dashReady = player.dashCooldown <= 0 ? 1 : Math.max(0, 1 - player.dashCooldown / PLAYER.dashCooldown);

    // The farmer never stops: the gap shrinks unless the turkey earns room back.
    if (!harmless) state.gap = Math.max(0, state.gap - 0.6 * dt);

    // Jump / double jump / dash / hide. A second jump in mid-air saves a mistimed first one.
    if (!harmless && controls.jump && !player.crouch) {
      if (player.onGround) {
        player.vy = -PLAYER.jumpVelocity;
        player.onGround = false;
        player.airJump = true;
      } else if (player.airJump) {
        // The second jump is a shorter hop, not a rocket: it buys time, not altitude.
        player.vy = -850;
        player.airJump = false;
      }
    }
    if (!harmless && controls.dash && player.dashCooldown <= 0) {
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.dashGain);
      events |= EVENT_DASH;
    }
    if (player.dashTime > 0) player.dashTime -= dt;
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    player.crouch = !harmless && controls.hiding && player.onGround;
    player.height = player.crouch ? PLAYER.crouchHeight : PLAYER.height;
    if (player.onGround) player.y = FIELD.groundY - player.height;

    // Gravity and landing.
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y < 0) {
        player.y = 0;
        if (player.vy < 0) player.vy = 0;
      }
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
        player.airJump = false;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.onGround) player.runPhase += dt * (dashing ? 22 : 13);

    // Title-screen autopilot hop: the backdrop turkey jumps the fences by itself.
    if (harmless && player.onGround) {
      for (const item of items) {
        if (!item.active || item.kind === KIND_CORN || item.kind === KIND_FEATHER || item.kind === KIND_HAY) continue;
        if (item.x > player.x && item.x - player.x < 170) {
          player.vy = -PLAYER.jumpVelocity;
          player.onGround = false;
          break;
        }
      }
    }

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnPattern();
      state.spawnTimer += STAGES[state.stage].spawn * (0.9 + random() * 0.4);
    }

    // Falling leaves drift down and sideways, forever.
    for (const leaf of leaves) {
      leaf.y += leaf.fall * dt;
      leaf.sway += dt * 2;
      leaf.x += Math.sin(leaf.sway) * 22 * dt - state.speed * 0.12 * dt;
      if (leaf.y > FIELD.height) {
        leaf.y = -12;
        leaf.x = random() * FIELD.width;
      }
      if (leaf.x < -12) leaf.x = FIELD.width + 10;
    }

    // Entities scroll, fall, collide.
    player.hidden = false;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.x -= state.speed * dt * (item.kind === KIND_FALLING ? 0.45 : 1);
      if (item.kind === KIND_FALLING) {
        item.y += item.speed * dt;
        if (item.y >= FIELD.groundY - item.height) {
          // Stuck in the ground: now a knife to jump, like any other.
          item.kind = KIND_KNIFE;
          item.y = FIELD.groundY - HAZARD.knife.height;
          item.height = HAZARD.knife.height;
          item.width = HAZARD.knife.width;
          item.speed = 0;
        }
      }
      if (item.x + item.width < -20 || item.y > FIELD.groundY + 10) {
        item.active = false;
        continue;
      }
      if (!item.passed && item.x + item.width < player.x) {
        item.passed = true;
        if (!harmless && (item.kind === KIND_FENCE || item.kind === KIND_OVEN || item.kind === KIND_KNIFE || item.kind === KIND_FALLING)) {
          state.score += 2;
        }
      }
      if (harmless || !overlaps(item, player)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += CORN.points;
        state.gap = Math.min(FARMER.maxGap, state.gap + CORN.gapGain);
        events |= EVENT_PICKUP;
      } else if (item.kind === KIND_FEATHER) {
        item.active = false;
        state.score += FEATHER.points;
        state.gap = Math.min(FARMER.maxGap, state.gap + FEATHER.gapGain);
        events |= EVENT_PICKUP;
      } else if (item.kind === KIND_HAY) {
        if (player.crouch) {
          // Hidden in the hay: the farmer loses the trail while the turkey stays put.
          player.hidden = true;
          state.hiddenTime += dt;
          state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.hideGain * dt);
          if (state.hiddenTime > 0.4) events |= EVENT_HIDDEN;
        } else if (player.invulnerable === 0) {
          item.active = false;
          state.gap = Math.max(0, state.gap - 8);
          player.invulnerable = 0.8;
          events |= EVENT_HIT;
        }
      } else if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.gap = Math.max(0, state.gap - hazardCost(item.kind));
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          events |= EVENT_OVER;
          return events;
        }
      } else {
        item.active = false;
      }
    }

    if (!harmless && state.gap <= 0) {
      events |= EVENT_OVER;
      return events;
    }
    if (!harmless && state.distance >= ESCAPE_DISTANCE) {
      state.score += 500;
      events |= EVENT_ESCAPED;
      return events;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
