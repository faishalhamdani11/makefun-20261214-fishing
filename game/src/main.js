// Tidebound — ride the tide to the fish.
// A complete fishing day in one canvas: pick a spot, read the tide gauge,
// charge the cast so the current carries your bait through the right depth
// zone, strike at the true bite, then land the fish by reeling between its
// surges. The day log counts every catch and what the day was worth; coins
// buy bait and rods that change the cast. Twelve species, four spots, four
// baits, three rods — all of them real, all of them in the modules beside
// this file: fish-species, tide-and-spots, cast-and-reel, day-log-shop,
// render-scene, audio-synth.

import { SPECIES, speciesById } from './fish-species.js';
import { SPOTS, DAY_START_MIN, DAY_END_MIN } from './tide-and-spots.js';
import { BAITS, RODS, freshDayLog, recordCatch } from './day-log-shop.js';
import {
  WORLD, say, splash, startCharge, releaseCast, updateFlight,
  updateDrift, pressDuringDrift, updateFight, endCast,
} from './cast-and-reel.js';
import { drawScene, LAYOUT } from './render-scene.js';
import { unlockAudio, sfx } from './audio-synth.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const g = {
  mode: 'aim', day: 1, dayMinutes: DAY_START_MIN + 95, time: 0,
  spotId: 'kelp', baitId: 'worm', rodId: 'bamboo',
  coins: 40, ownedRods: ['bamboo'],
  baitStock: { worm: 10, shrimp: 4, squid: 2, glow: 1 },
  log: freshDayLog(), lure: null, fish: null, fight: null, landed: null,
  power: 0, powerDir: 1, message: '', messageT: 0,
  particles: [], ambient: [], rand: mulberry32(20261214),
};
window.__tidebound = g;

function spawnAmbient() {
  g.ambient = [];
  const pool = SPECIES.filter((s) => s.spots.includes(g.spotId));
  const zoneY = { surface: WORLD.waterY + 44, mid: WORLD.waterY + 128, deep: WORLD.waterY + 238 };
  for (let i = 0; i < 7; i++) {
    const species = pool[Math.floor(g.rand() * pool.length)] || SPECIES[0];
    g.ambient.push({
      species,
      x: 300 + g.rand() * 600,
      y: zoneY[species.zone] + (g.rand() - 0.5) * 34,
      facing: g.rand() < 0.5 ? 1 : -1,
      speed: 16 + g.rand() * 30,
      size: 44 + g.rand() * 42,
      wiggle: g.rand() * 6,
    });
  }
}

function setSpot(id) {
  if (g.spotId === id) return;
  g.spotId = id;
  spawnAmbient();
  const spot = SPOTS.find((s) => s.id === id);
  say(g, `${spot.name} — ${spot.note}`, 3);
}

const input = { hold: false, left: false, right: false, up: false, down: false, reelIn: false };

function pressAction() {
  unlockAudio();
  if (g.mode === 'aim') startCharge(g);
  else if (g.mode === 'drift') pressDuringDrift(g);
  else if (g.mode === 'landed') continueAfterLanding();
  else if (g.mode === 'dayend') startNextDay();
}

function releaseAction() {
  if (g.mode === 'charge') releaseCast(g);
}

function continueAfterLanding() {
  g.landed = null;
  endCast(g);
  if (g.dayMinutes >= DAY_END_MIN) enterDayEnd();
}

function enterDayEnd() {
  endCast(g);
  g.mode = 'dayend';
  sfx.dayEndBell();
}

function startNextDay() {
  g.day += 1;
  g.dayMinutes = DAY_START_MIN;
  g.log = freshDayLog();
  g.mode = 'aim';
  say(g, `Day ${g.day}. The flood is coming in — cast with it.`, 3.4);
}

function toggleShop() {
  if (g.mode === 'shop') { g.mode = g.shopReturn || 'aim'; return; }
  if (['aim', 'landed', 'dayend'].includes(g.mode)) {
    g.shopReturn = g.mode;
    g.mode = 'shop';
  }
}

function buyRod(index) {
  const rod = RODS[index];
  if (g.ownedRods.includes(rod.id)) {
    g.rodId = rod.id;
    sfx.shopBuy();
    say(g, `${rod.name} equipped.`);
  } else if (g.coins >= rod.price) {
    g.coins -= rod.price;
    g.ownedRods.push(rod.id);
    g.rodId = rod.id;
    sfx.shopBuy();
    say(g, `${rod.name} is yours. Feel that reach.`);
  } else {
    say(g, `${rod.name} costs ${rod.price} coins — the log says ${g.coins}.`);
  }
}

function buyBait(index) {
  const bait = BAITS[index];
  if (g.coins >= bait.price) {
    g.coins -= bait.price;
    g.baitStock[bait.id] += bait.pack;
    sfx.shopBuy();
    say(g, `${bait.name} ×${bait.pack} in the tackle box.`);
  } else {
    say(g, `Not enough coins for ${bait.name}.`);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'arrowup' || key === 'arrowdown') e.preventDefault();
  unlockAudio();
  if (key === ' ') { input.hold = true; pressAction(); }
  else if (key === 'arrowleft' || key === 'a') input.left = true;
  else if (key === 'arrowright' || key === 'd') input.right = true;
  else if (key === 'arrowup' || key === 'w') input.up = true;
  else if (key === 'arrowdown' || key === 's') input.down = true;
  else if (key === 'r') input.reelIn = true;
  else if (key === 'b' || key === 'escape') toggleShop();
  else if (key === 'q' && g.mode === 'aim') {
    const i = BAITS.findIndex((b) => b.id === g.baitId);
    g.baitId = BAITS[(i + 1) % BAITS.length].id;
  } else if (['1', '2', '3', '4'].includes(key) && g.mode === 'aim') {
    setSpot(SPOTS[Number(key) - 1].id);
  }
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (key === ' ') { input.hold = false; releaseAction(); }
  else if (key === 'arrowleft' || key === 'a') input.left = false;
  else if (key === 'arrowright' || key === 'd') input.right = false;
  else if (key === 'arrowup' || key === 'w') input.up = false;
  else if (key === 'arrowdown' || key === 's') input.down = false;
  else if (key === 'r') input.reelIn = false;
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (WORLD.W / rect.width),
    y: (e.clientY - rect.top) * (WORLD.H / rect.height),
  };
}

function hit(rect, p) {
  return p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}

canvas.addEventListener('mousedown', (e) => {
  const p = canvasPoint(e);
  unlockAudio();
  if (g.mode === 'shop') {
    for (let i = 0; i < RODS.length; i++) if (hit(LAYOUT.shopRodRow(i), p)) { buyRod(i); return; }
    for (let i = 0; i < BAITS.length; i++) if (hit(LAYOUT.shopBaitRow(i), p)) { buyBait(i); return; }
    return;
  }
  if (g.mode === 'aim') {
    for (let i = 0; i < SPOTS.length; i++) if (hit(LAYOUT.spotTab(i), p)) { setSpot(SPOTS[i].id); return; }
    for (let i = 0; i < BAITS.length; i++) if (hit(LAYOUT.baitPill(i), p)) { g.baitId = BAITS[i].id; return; }
  }
  input.hold = true;
  pressAction();
});

window.addEventListener('mouseup', () => {
  if (input.hold) { input.hold = false; releaseAction(); }
});

function update(dt) {
  g.time += dt;
  g.messageT = Math.max(0, g.messageT - dt);

  // The day runs 06:00 to 18:00 in about four and a half real minutes.
  if (!['shop', 'dayend'].includes(g.mode)) {
    g.dayMinutes += dt * (720 / 270);
  }
  if (g.dayMinutes >= DAY_END_MIN && ['aim', 'charge', 'drift', 'flight'].includes(g.mode)) {
    enterDayEnd();
    return;
  }

  if (g.mode === 'charge') {
    g.power += g.powerDir * dt * 0.85;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.mode === 'flight') {
    updateFlight(g, dt);
  } else if (g.mode === 'drift') {
    updateDrift(g, dt, input);
  } else if (g.mode === 'fight') {
    updateFight(g, dt, input);
  }

  for (const a of g.ambient) {
    a.x += a.facing * a.speed * dt;
    a.wiggle += dt * 6;
    if (a.x > WORLD.panelX - 40) a.facing = -1;
    if (a.x < 300) a.facing = 1;
  }
  for (const p of g.particles) {
    p.t += dt;
    if (p.kind === 'drop' || p.kind === 'spark') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
    } else if (p.kind === 'ring') {
      p.r += 46 * dt;
    }
  }
  g.particles = g.particles.filter((p) => p.t < p.life);
}

// Deterministic demo scenes for screenshots: real game state, set up exactly
// as play would reach it, so the renders are honest frames of the game.
function seedLog(entries) {
  g.log = freshDayLog();
  for (const [id, kg, coins, clock] of entries) {
    recordCatch(g.log, speciesById(id), kg, coins, clock);
  }
}

function setupDemo(name) {
  g.rand = mulberry32(777);
  if (name === 'cover') {
    g.spotId = 'lighthouse'; g.dayMinutes = 785; g.baitId = 'squid'; g.rodId = 'carbon';
    g.ownedRods = ['bamboo', 'carbon']; g.coins = 486;
    g.baitStock = { worm: 6, shrimp: 4, squid: 7, glow: 2 };
    seedLog([
      ['sardine', 0.3, 2, '07:12'], ['mackerel', 1.0, 14, '08:03'],
      ['seabass', 2.4, 53, '09:21'], ['snapper', 3.1, 93, '10:47'],
      ['mahi', 3.4, 150, '12:05'],
    ]);
    const tuna = speciesById('tuna');
    g.fish = { species: tuna, kg: 11.4, x: 640, y: WORLD.waterY + 16, facing: -1, stage: 'hooked', wiggle: 2.2 };
    g.fight = { distance: 0.52, tension: 0.92, phase: 'calm', phaseT: 2, overT: 0, slackT: 0, reelClickT: 0 };
    g.lure = { x: 640, y: WORLD.waterY + 16 };
    g.mode = 'fight';
    splash(g, 640, WORLD.waterY, 26, 190);
    splash(g, 560, WORLD.waterY, 10, 90);
  } else if (name === 'depth') {
    g.spotId = 'coral'; g.dayMinutes = 1000; g.baitId = 'glow'; g.rodId = 'carbon';
    g.ownedRods = ['bamboo', 'carbon']; g.coins = 392;
    g.baitStock = { worm: 4, shrimp: 3, squid: 5, glow: 4 };
    seedLog([
      ['snapper', 2.2, 66, '09:40'], ['trout', 2.8, 112, '13:15'], ['barracuda', 4.1, 148, '15:02'],
    ]);
    const trout = speciesById('trout');
    g.lure = { x: 648, y: WORLD.waterY + 196, depthY: WORLD.waterY + 196, jigT: 0, attract: 0, cooldown: 0 };
    g.fish = { species: trout, kg: 3.2, x: 548, y: WORLD.waterY + 212, facing: 1, stage: 'nibble', t: 0.3, nibbles: 2, wiggle: 1.4 };
    g.mode = 'drift';
    say(g, 'Ebb tide: the current drags the Glow Lure over the deep ledge…', 99);
    g.particles.push({ kind: 'ring', x: 648, y: WORLD.waterY + 2, r: 16, life: 0.9, t: 0.2 });
  } else if (name === 'shop') {
    g.spotId = 'mangrove'; g.dayMinutes = 670; g.baitId = 'shrimp'; g.rodId = 'carbon';
    g.ownedRods = ['bamboo', 'carbon']; g.coins = 486;
    g.baitStock = { worm: 8, shrimp: 6, squid: 3, glow: 1 };
    seedLog([
      ['sardine', 0.4, 2, '06:48'], ['seabass', 1.9, 42, '07:35'],
      ['jack', 3.3, 112, '08:52'], ['seabass', 2.7, 59, '09:44'],
      ['jack', 4.2, 143, '10:31'], ['koi', 1.1, 176, '11:02'],
    ]);
    g.mode = 'shop';
    g.shopReturn = 'aim';
  } else if (name === 'climax') {
    g.spotId = 'mangrove'; g.dayMinutes = 1055; g.baitId = 'worm'; g.rodId = 'tideglass';
    g.ownedRods = ['bamboo', 'carbon', 'tideglass']; g.coins = 1204;
    g.baitStock = { worm: 3, shrimp: 5, squid: 4, glow: 2 };
    seedLog([
      ['sardine', 0.3, 2, '06:40'], ['seabass', 2.1, 46, '07:58'],
      ['jack', 3.8, 129, '09:12'], ['seabass', 3.0, 66, '10:26'],
      ['jack', 4.6, 156, '11:47'], ['grouper', 8.4, 403, '13:20'],
      ['seabass', 1.6, 35, '15:05'], ['jack', 2.4, 82, '16:31'],
      ['koi', 2.6, 416, '17:35'],
    ]);
    const koi = speciesById('koi');
    g.landed = { species: koi, kg: 2.6, coins: 416 };
    g.mode = 'landed';
    splash(g, WORLD.dockEdgeX + 30, WORLD.waterY, 22, 150);
  }
  spawnAmbient();
}

const demoName = new URLSearchParams(location.search).get('demo');
if (demoName) setupDemo(demoName);
else spawnAmbient();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!demoName) update(dt);
  else { g.time += dt; g.messageT = Math.max(0, g.messageT - dt); }
  drawScene(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
