// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn on canvas in one autumn palette: a running turkey with a
// fanned tail, the farmer chasing from the left, fences, ovens, falling knives, haystacks
// to hide in, corn and feathers, and a parallax farm / barn / kitchen backdrop.
import { ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE, STAGES } from './config.js';
import { KIND_CORN, KIND_FALLING, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 150, line: 32, bottom: 76 };
const LIFE_SIZE = 22;
const LIFE_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel(' m');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function skyGradient(stage) {
    const colors = stage === 0 ? PALETTE.skyFarm : stage === 1 ? PALETTE.skyBarn : PALETTE.skyKitchen;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);
    return gradient;
  }

  function drawBackdrop(state) {
    context.fillStyle = skyGradient(state.stage);
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low autumn sun and drifting clouds.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1080, 110, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,246,229,0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + state.distance * 6) % 1500) - 100;
      context.beginPath();
      context.ellipse(cx, 90 + i * 46, 90, 20, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills, then the stage's own silhouette: barn, then kitchen rooftops.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 90 - Math.sin((x + state.distance * 8) * 0.004) * 40);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    const offset = (state.distance * 30) % 320;
    if (state.stage === 0) {
      // Fence posts and pumpkins along the farmyard.
      context.fillStyle = PALETTE.hill;
      for (let x = -offset; x < FIELD.width; x += 320) {
        context.fillRect(x, FIELD.groundY - 84, 130, 84);
        context.fillStyle = PALETTE.barnRoof;
        context.beginPath();
        context.moveTo(x - 12, FIELD.groundY - 84);
        context.lineTo(x + 65, FIELD.groundY - 122);
        context.lineTo(x + 142, FIELD.groundY - 84);
        context.closePath();
        context.fill();
        context.fillStyle = PALETTE.hill;
      }
    } else if (state.stage === 1) {
      context.fillStyle = PALETTE.barnWood;
      for (let x = -offset; x < FIELD.width; x += 320) {
        context.fillRect(x, FIELD.groundY - 170, 150, 170);
        context.fillStyle = PALETTE.barnRoof;
        context.beginPath();
        context.moveTo(x - 10, FIELD.groundY - 170);
        context.lineTo(x + 75, FIELD.groundY - 225);
        context.lineTo(x + 160, FIELD.groundY - 170);
        context.closePath();
        context.fill();
        context.fillStyle = PALETTE.barnWood;
      }
    } else {
      // Kitchen windows glow warm against the dusk wall.
      context.fillStyle = PALETTE.kitchenWall;
      context.fillRect(0, FIELD.groundY - 190, FIELD.width, 190);
      for (let x = 60 - offset; x < FIELD.width; x += 320) {
        context.fillStyle = '#ffd166';
        context.fillRect(x, FIELD.groundY - 160, 90, 110);
        context.fillStyle = PALETTE.kitchenWall;
        context.fillRect(x + 42, FIELD.groundY - 160, 6, 110);
        context.fillRect(x, FIELD.groundY - 110, 90, 6);
      }
    }
    // Ground with a grassy top edge.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 12);
    // Pumpkins sitting on the ground, scrolling with the world.
    context.fillStyle = PALETTE.pumpkin;
    for (let x = 200 - ((state.distance * 30) % 420); x < FIELD.width; x += 420) {
      context.beginPath();
      context.ellipse(x, FIELD.groundY - 12, 22, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Falling leaves.
    for (const leaf of state.leaves) {
      context.fillStyle = PALETTE.leaf[leaf.color];
      context.save();
      context.translate(leaf.x, leaf.y);
      context.rotate(Math.sin(leaf.sway) * 0.6);
      context.fillRect(-5, -3, 10, 6);
      context.restore();
    }
  }

  /** The turkey: a fanned tail, a plump body, a small head with beak and wattle, running legs. */
  function drawTurkey(player, hidden) {
    if (hidden) return; // tucked inside the haystack — only a tail feather pokes out
    const cx = player.x + player.width / 2;
    const bottom = player.y + player.height;
    const crouch = player.height < 50;
    const legSwing = Math.sin(player.runPhase) * (player.onGround ? 10 : 2);
    // Legs.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 8, bottom - 8);
    context.lineTo(cx - 8 + legSwing, FIELD.groundY + 2);
    context.moveTo(cx + 8, bottom - 8);
    context.lineTo(cx + 8 - legSwing, FIELD.groundY + 2);
    context.stroke();
    // Tail fan, five feathers.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI * 0.5 + (i - 2) * 0.34;
      context.fillStyle = PALETTE.tail[i];
      context.save();
      context.translate(cx - 14, bottom - 22);
      context.rotate(angle + Math.PI / 2);
      context.beginPath();
      context.ellipse(0, -26, 11, 26, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, bottom - (crouch ? 14 : 24), 30, crouch ? 14 : 22, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#6b3a1e';
    context.beginPath();
    context.ellipse(cx - 4, bottom - (crouch ? 14 : 24), 16, 10, -0.3, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye.
    const hy = bottom - (crouch ? 26 : 52);
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(cx + 18, hy, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 28, hy - 2);
    context.lineTo(cx + 44, hy + 3);
    context.lineTo(cx + 28, hy + 7);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + 24, hy + 11, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1c1410';
    context.beginPath();
    context.arc(cx + 22, hy - 3, 2.5, 0, Math.PI * 2);
    context.fill();
    // Panic sweat drop when the farmer is close.
    if (player.invulnerable > 0) {
      context.fillStyle = '#bfe3ff';
      context.beginPath();
      context.ellipse(cx + 34, hy - 16, 4, 6, 0.3, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** The farmer, running in from the left edge — the closer he is, the more of him shows. */
  function drawFarmer(state) {
    const closeness = 1 - state.gap / 100; // 0 = far behind, 1 = grabbing distance
    const x = 20 + closeness * 150;
    const bob = Math.sin(state.elapsed * 14) * 4;
    const base = FIELD.groundY;
    context.save();
    context.globalAlpha = 0.55 + closeness * 0.45;
    // Legs mid-stride.
    context.strokeStyle = '#2e3a4a';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(x + 20, base - 46 + bob);
    context.lineTo(x + 8, base);
    context.moveTo(x + 20, base - 46 + bob);
    context.lineTo(x + 34, base);
    context.stroke();
    // Body in overalls and shirt.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 4, base - 96 + bob, 34, 52);
    context.fillStyle = '#2e3a4a';
    context.fillRect(x + 4, base - 62 + bob, 34, 18);
    // Reaching arm and pitchfork.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x + 36, base - 88 + bob);
    context.lineTo(x + 58, base - 72 + bob);
    context.stroke();
    context.strokeStyle = '#8a6a3a';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + 52, base - 108 + bob);
    context.lineTo(x + 66, base - 52 + bob);
    context.stroke();
    // Head with straw hat and moustache.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(x + 21, base - 108 + bob, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(x + 2, base - 124 + bob, 38, 6);
    context.fillRect(x + 10, base - 138 + bob, 22, 16);
    context.fillStyle = '#f2e3c9';
    context.beginPath();
    context.arc(x + 27, base - 100 + bob, 4, 0, Math.PI);
    context.fill();
    context.restore();
  }

  function drawOven(item) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = '#22262e';
    context.fillRect(item.x + 8, item.y + 8, item.width - 16, 24);
    // Fire glowing in the oven window.
    context.fillStyle = PALETTE.ovenFire;
    context.beginPath();
    context.moveTo(item.x + 14, item.y + 30);
    context.lineTo(item.x + item.width / 2, item.y + 12);
    context.lineTo(item.x + item.width - 14, item.y + 30);
    context.closePath();
    context.fill();
    context.fillStyle = '#c9ced6';
    context.fillRect(item.x + 6, item.y + 40, item.width - 12, 5);
    context.fillStyle = PALETTE.danger;
    text('HOT!', item.x + item.width / 2, item.y + item.height - 6, 15, PALETTE.danger, 'center');
  }

  function drawKnife(item) {
    const handle = item.height * 0.32;
    context.fillStyle = PALETTE.handle;
    context.fillRect(item.x + item.width * 0.38, item.y, item.width * 0.24, handle);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x, item.y + handle);
    context.lineTo(item.x + item.width, item.y + handle);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.closePath();
    context.fill();
  }

  function drawFence(item) {
    context.fillStyle = '#c98a3a';
    context.fillRect(item.x, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 8, item.y, 8, item.height);
    context.fillRect(item.x, item.y + 8, item.width, 9);
    context.fillRect(item.x, item.y + item.height - 16, item.width, 9);
    context.fillStyle = '#f2c94c';
    context.fillRect(item.x, item.y + 8, item.width, 3);
    context.fillStyle = '#e8a33c';
    context.beginPath();
    context.moveTo(item.x + 4, item.y - 8);
    context.lineTo(item.x + 12, item.y - 8);
    context.lineTo(item.x + 8, item.y);
    context.closePath();
    context.fill();
  }

  function drawHay(item, hiddenTurkey) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height, item.width / 2, item.height, 0, Math.PI, 0, true);
    context.closePath();
    context.fill();
    context.strokeStyle = '#b57f22';
    context.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(item.x + item.width / 2, item.y + item.height);
      context.lineTo(item.x + item.width / 2 + i * 16, item.y + 8);
      context.stroke();
    }
    if (hiddenTurkey) {
      // The turkey is in there: one tail feather and a pair of eyes give it away.
      context.fillStyle = PALETTE.tail[1];
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + 2, 8, 16, 0.3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1c1410';
      context.beginPath();
      context.arc(item.x + item.width / 2 - 8, item.y + item.height - 26, 3, 0, Math.PI * 2);
      context.arc(item.x + item.width / 2 + 8, item.y + item.height - 26, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawCorn(item) {
    context.fillStyle = '#7fb069';
    context.fillRect(item.x + item.width / 2 - 2, item.y - 8, 4, 10);
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, item.height / 2, 0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9a521';
    context.fillRect(item.x + item.width / 2 - 6, item.y + 4, 3, item.height - 8);
    context.fillRect(item.x + item.width / 2 + 3, item.y + 4, 3, item.height - 8);
  }

  function drawFeather(item) {
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, 7, 13, 0.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9a86a';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(item.x + item.width / 2, item.y + 2);
    context.lineTo(item.x + item.width / 2, item.y + item.height - 2);
    context.stroke();
  }

  function drawField(state) {
    drawBackdrop(state);
    const player = state.player;
    const playerHidden = player.hidden;
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item);
      else if (item.kind === KIND_FEATHER) drawFeather(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_OVEN) drawOven(item);
      else if (item.kind === KIND_KNIFE || item.kind === KIND_FALLING) drawKnife(item);
      else if (item.kind === KIND_HAY) {
        const hidingHere = playerHidden && item.x < player.x + player.width && item.x + item.width > player.x;
        drawHay(item, hidingHere);
      }
    }
    drawFarmer(state);
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) drawTurkey(player, playerHidden);
    if (playerHidden) {
      text('HIDDEN!', player.x + player.width / 2, player.y - 16, 20, PALETTE.good, 'center');
    }
  }

  function drawHud(state, muted) {
    context.textBaseline = 'top';
    // Top bar: score, distance, stage, lives.
    context.fillStyle = 'rgba(36,22,16,0.72)';
    context.fillRect(0, 0, FIELD.width, 64);
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left', 'top');
    text(`${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, FIELD.width / 2, 18, 28, PALETTE.text, 'center', 'top');
    text(state.stageName, FIELD.width / 2, 46, 16, PALETTE.muted, 'center', 'top');
    text('Lives', FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) - 70, 18, 28, PALETTE.text, 'right', 'top');
    for (let life = 0; life < LIVES; life += 1) {
      const x = FIELD.width - 24 - (LIVES - life) * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(255,246,229,0.25)';
      context.beginPath();
      context.arc(x + 8, 32, 8, 0, Math.PI * 2);
      context.arc(x + 18, 32, 8, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(x, 34);
      context.lineTo(x + 13, 52);
      context.lineTo(x + 26, 34);
      context.closePath();
      context.fill();
    }
    // Farmer proximity bar (bottom left) and dash meter (bottom right).
    const barX = 24;
    const barY = FIELD.height - 44;
    const barWidth = 300;
    context.fillStyle = 'rgba(36,22,16,0.72)';
    context.fillRect(barX - 8, barY - 24, barWidth + 16, 52);
    text('FARMER', barX, barY - 20, 14, PALETTE.muted, 'left', 'top');
    context.fillStyle = '#3a2a1a';
    context.fillRect(barX, barY, barWidth, 12);
    context.fillStyle = state.gap < 25 ? PALETTE.danger : PALETTE.good;
    context.fillRect(barX, barY, barWidth * (state.gap / 100), 12);
    text('YOU', barX + barWidth + 12, barY - 2, 14, PALETTE.text, 'left', 'top');
    const dashX = FIELD.width - 224;
    text('DASH [Shift]', dashX, barY - 20, 14, PALETTE.muted, 'left', 'top');
    context.fillStyle = '#3a2a1a';
    context.fillRect(dashX, barY, 200, 12);
    context.fillStyle = state.dashReady >= 1 ? PALETTE.good : PALETTE.sun;
    context.fillRect(dashX, barY, 200 * state.dashReady, 12);
    if (muted) text('MUTED (M)', FIELD.width - 24, 76, 16, PALETTE.muted, 'right', 'top');
    if (state.gap < 25) {
      text("HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 84, 24, PALETTE.danger, 'center', 'top');
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x + 2, y + 2, PANEL.width - 4, height - 4);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 24, PALETTE.corn, 'center');
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      const lines = [
        'Thanksgiving is coming — and YOU are dinner.',
        'Outrun the farmer: jump fences and ovens,',
        'dodge the knives, hide in the haystacks,',
        'dash for your life. Escape 1500 m!',
        '',
        'Jump: Space / ↑ / click    Hide: ↓    Dash: Shift / X',
        'Jump again in mid-air for a double jump.',
        'Grab corn to stay ahead. The farmer never stops.',
        bestLabel(best),
      ];
      drawPanel('GOBBLE GETAWAY', lines, 'Press Space or click to run!', PALETTE.panelEdge);
      return;
    }
    drawHud(state, muted);
    if (screen === SCREEN_PLAY && state.gap < 25) {
      // Danger vignette: the screen edges pulse red while the farmer is about to grab you.
      const pulse = 0.1 + 0.07 * Math.sin(state.elapsed * 6);
      context.fillStyle = `rgba(255,60,40,${pulse.toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, 26);
      context.fillRect(0, FIELD.height - 26, FIELD.width, 26);
      context.fillRect(0, 0, 26, FIELD.height);
      context.fillRect(FIELD.width - 26, 0, 26, FIELD.height);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The farmer waits for no turkey.', '...except right now, apparently.'], 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      const lines = [finalLabel(state.score), bestLabel(best), '', 'The farmer caught you. Dinner is served.'];
      drawPanel('CAUGHT!', lines, 'Press Space or click to run again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      const lines = [finalLabel(state.score), bestLabel(best), '', 'You made it past the kitchen and into the wild!', 'The turkey lives to gobble another day.'];
      drawPanel('ESCAPED!', lines, 'Press Space or click to run again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
