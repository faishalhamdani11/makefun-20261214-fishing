// Cast, drift, bite and fight — the decisions of Tidebound.
//
// 1. Charge the cast: power decides where the lure lands in the current.
// 2. Drift: the tide carries the lure; you swim it up or down between the
//    surface, mid and deep zones and jig it to draw attention. Which species
//    can bite is set by spot + zone + bait + tide phase + time of day.
// 3. Read the bite: nibbles first, then a short true-bite window. Striking at
//    a nibble scares the fish; striking late loses it.
// 4. Fight: reel while the fish rests, give line when it surges with the
//    current. Tension past the rod's limit snaps the line; a slack line lets
//    the hook fall out. Mashing loses fish; reading the fish lands them.

import { SPECIES, biteWeight, rollWeightKg, catchValueCoins } from './fish-species.js';
import { spotById, tideAt, dayPartAt, currentPxPerSec, clockLabel } from './tide-and-spots.js';
import { baitById, rodById, recordCatch } from './day-log-shop.js';
import { sfx } from './audio-synth.js';

export const WORLD = {
  W: 1280, H: 720, panelX: 944, waterY: 404,
  dockEdgeX: 210, fisherX: 150, rodTipX: 322, rodTipY: 248,
};

export function zoneAtY(y) {
  if (y < WORLD.waterY + 66) return 'surface';
  if (y < WORLD.waterY + 176) return 'mid';
  return 'deep';
}

export function say(g, text, seconds = 2.6) {
  g.message = text;
  g.messageT = seconds;
}

export function splash(g, x, y, n = 16, spread = 130) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      kind: 'drop', x, y,
      vx: (g.rand() - 0.5) * spread * 2, vy: -60 - g.rand() * 190,
      life: 0.55 + g.rand() * 0.4, t: 0,
    });
  }
  g.particles.push({ kind: 'ring', x, y: y + 2, r: 6, life: 0.9, t: 0 });
}

export function startCharge(g) {
  if (g.baitStock[g.baitId] <= 0) {
    say(g, `Out of ${baitById(g.baitId).name}! Press B for the shop.`);
    return;
  }
  g.mode = 'charge';
  g.power = 0;
  g.powerDir = 1;
}

export function releaseCast(g) {
  const rod = rodById(g.rodId);
  g.baitStock[g.baitId] -= 1;
  const landX = Math.min(928, 372 + g.power * rod.reach * 520);
  g.lure = {
    x: WORLD.rodTipX, y: WORLD.rodTipY, landX,
    t: 0, flight: 0.62 + g.power * 0.35, depthY: WORLD.waterY + 40,
    jigT: 0, attract: 0, cooldown: 1.2,
  };
  g.fish = null;
  g.mode = 'flight';
  sfx.castWhoosh();
}

export function updateFlight(g, dt) {
  const l = g.lure;
  l.t += dt / l.flight;
  const t = Math.min(1, l.t);
  l.x = WORLD.rodTipX + (l.landX - WORLD.rodTipX) * t;
  const arc = Math.sin(t * Math.PI) * (120 + g.power * 90);
  l.y = WORLD.rodTipY + (WORLD.waterY + 6 - WORLD.rodTipY) * t - arc;
  if (t >= 1) {
    l.y = WORLD.waterY + 26;
    l.depthY = l.y;
    g.mode = 'drift';
    splash(g, l.x, WORLD.waterY, 14, 90);
    sfx.lureSplash();
    say(g, 'Lure drifting with the tide. ↑↓ depth · SPACE jig · R reel in', 3.2);
  }
}

function pickBitingSpecies(g, zone) {
  const tide = tideAt(g.dayMinutes);
  const part = dayPartAt(g.dayMinutes);
  let total = 0;
  const weighted = [];
  for (const sp of SPECIES) {
    const w = biteWeight(sp, g.spotId, zone, g.baitId, tide.phase, part);
    if (w > 0) { weighted.push([sp, w]); total += w; }
  }
  if (!total) return null;
  let roll = g.rand() * total;
  for (const [sp, w] of weighted) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return weighted[weighted.length - 1][0];
}

export function updateDrift(g, dt, input) {
  const l = g.lure;
  const spot = spotById(g.spotId);
  const tide = tideAt(g.dayMinutes);
  const current = currentPxPerSec(spot, tide);

  // The tide carries the lure; the player swims it between zones and can
  // fight the drift a little, but the current always has the last word.
  l.x += current * dt;
  if (input.left) l.x -= 55 * dt;
  if (input.right) l.x += 55 * dt;
  const maxDepthY = WORLD.waterY + 292 * spot.depth;
  if (input.down) l.depthY += 95 * dt;
  if (input.up) l.depthY -= 95 * dt;
  l.depthY = Math.max(WORLD.waterY + 22, Math.min(maxDepthY, l.depthY));
  l.y += (l.depthY - l.y) * Math.min(1, dt * 3.2);
  l.jigT = Math.max(0, l.jigT - dt);
  if (l.jigT > 0) l.y -= Math.sin((0.45 - l.jigT) / 0.45 * Math.PI) * 26 * dt * 4;

  if (l.x < WORLD.dockEdgeX + 46 || l.x > 936) {
    say(g, l.x < WORLD.dockEdgeX + 46 ? 'The ebb dragged it back to the dock.' : 'The flood carried it out of reach.');
    endCast(g);
    return;
  }
  if (input.reelIn) {
    say(g, 'Reeled in. Cast again when the tide is right.');
    endCast(g);
    return;
  }

  const zone = zoneAtY(l.y);
  if (!g.fish) {
    l.cooldown -= dt;
    const candidate = pickBitingSpecies(g, zone);
    const jigBoost = l.jigT > 0 ? 2.1 : 1;
    if (candidate && l.cooldown <= 0) {
      l.attract += dt * jigBoost * (0.16 + Math.min(1, Math.abs(current) / 60) * 0.1);
      if (l.attract > 1) {
        l.attract = 0;
        const fromLeft = g.rand() < 0.5;
        g.fish = {
          species: candidate, kg: rollWeightKg(candidate, g.rand),
          x: l.x + (fromLeft ? -190 : 190), y: l.y + 14, facing: fromLeft ? 1 : -1,
          stage: 'approach', t: 0, nibbles: 1 + Math.floor(g.rand() * 3), wiggle: g.rand() * 6,
        };
      }
    } else {
      l.attract = Math.max(0, l.attract - dt * 0.2);
      if (!candidate && l.cooldown <= -4) {
        say(g, `Nothing feeds ${zone} on ${baitById(g.baitId).name} here. Move zones or change bait.`, 3);
        l.cooldown = 2;
      }
    }
    return;
  }

  const f = g.fish;
  f.wiggle += dt * (f.stage === 'bite' ? 16 : 7);
  if (f.stage === 'approach') {
    const dx = l.x - f.x;
    f.facing = dx >= 0 ? 1 : -1;
    f.x += Math.sign(dx) * Math.min(Math.abs(dx), 150 * dt);
    f.y += ((l.y + 16) - f.y) * Math.min(1, dt * 3);
    if (Math.abs(dx) < 44) { f.stage = 'nibble'; f.t = 0; }
  } else if (f.stage === 'nibble') {
    f.t += dt;
    f.x += ((l.x - f.facing * 40) - f.x) * Math.min(1, dt * 4);
    if (f.t > 0.62) {
      f.t = 0;
      f.nibbles -= 1;
      sfx.nibble();
      g.particles.push({ kind: 'ring', x: l.x, y: WORLD.waterY + 2, r: 4, life: 0.7, t: 0 });
      if (f.nibbles <= 0) {
        f.stage = 'bite';
        f.t = 0;
        f.window = g.rodId === 'tideglass' ? 1.05 : 0.78;
        sfx.biteAlarm();
        splash(g, l.x, WORLD.waterY, 10, 70);
      }
    }
  } else if (f.stage === 'bite') {
    f.t += dt;
    f.x += ((l.x - f.facing * 30) - f.x) * Math.min(1, dt * 6);
    if (f.t > f.window) {
      say(g, `Too slow — the ${f.species.name} spat the ${baitById(g.baitId).name}.`);
      g.fish = null;
      l.cooldown = 1.6;
    }
  }
}

// SPACE / click during drift: jig when nothing is near, strike at a nibble
// (risky) or at the true bite (the hook sets).
export function pressDuringDrift(g) {
  const l = g.lure;
  if (!g.fish) {
    l.jigT = 0.45;
    return;
  }
  const f = g.fish;
  if (f.stage === 'bite') {
    hookFish(g);
  } else if (f.stage === 'nibble') {
    if (g.rand() < 0.55) {
      say(g, `Struck at a nibble — the ${f.species.name} spooked!`);
      g.fish = null;
      l.cooldown = 1.8;
    } else {
      say(g, 'Early strike… and it held!');
      hookFish(g);
    }
  } else {
    l.jigT = 0.45;
  }
}

export function hookFish(g) {
  const f = g.fish;
  const dist = Math.max(0.25, Math.min(1, (g.lure.x - 330) / 600));
  g.fight = {
    distance: dist, tension: 0.42, phase: 'calm',
    phaseT: 1.1 + g.rand() * f.species.surgeEvery * 0.5,
    overT: 0, slackT: 0, reelClickT: 0,
  };
  f.stage = 'hooked';
  g.mode = 'fight';
  sfx.hookSet();
  splash(g, f.x, WORLD.waterY, 22, 150);
  say(g, `Hooked a ${f.species.name}! Hold SPACE to reel, release when it surges.`, 3.4);
}

export function updateFight(g, dt, input) {
  const f = g.fish;
  const fight = g.fight;
  const rod = rodById(g.rodId);
  const spot = spotById(g.spotId);
  const tide = tideAt(g.dayMinutes);
  const strength = f.species.strength * (0.75 + f.kg / 14);
  const currentHelp = tide.flow * spot.currentMul * 0.16; // flood drags fish seaward-right

  fight.phaseT -= dt;
  if (fight.phase === 'calm' && fight.phaseT <= 0) {
    fight.phase = 'telegraph';
    fight.phaseT = 0.62;
    sfx.surgeWarning();
  } else if (fight.phase === 'telegraph' && fight.phaseT <= 0) {
    fight.phase = 'surge';
    fight.phaseT = 1.05 + g.rand() * 0.5;
    splash(g, f.x, WORLD.waterY, 18, 170);
  } else if (fight.phase === 'surge' && fight.phaseT <= 0) {
    fight.phase = 'calm';
    fight.phaseT = f.species.surgeEvery * (0.75 + g.rand() * 0.6);
  }

  const reeling = input.hold;
  if (reeling) {
    fight.distance -= dt * 0.085 * rod.reelSpeed * (1.25 - fight.tension * 0.55);
    fight.tension += dt * (0.34 + strength * 0.3 + Math.max(0, currentHelp));
    fight.reelClickT -= dt;
    if (fight.reelClickT <= 0) { fight.reelClickT = 0.14; sfx.reelClick(); }
  } else {
    fight.tension -= dt * 0.55;
  }
  if (fight.phase === 'surge') {
    if (reeling) fight.tension += dt * (0.85 + strength * 0.55);
    else fight.distance += dt * 0.055 * strength * (1 + Math.max(0, currentHelp) * 2);
    f.wiggle += dt * 22;
  } else {
    f.wiggle += dt * 11;
  }
  fight.tension = Math.max(0, Math.min(1.45, fight.tension));
  fight.distance = Math.max(0, Math.min(1.08, fight.distance));

  // Fish position follows distance; it thrashes at the surface when close.
  const targetX = 348 + fight.distance * 560;
  f.x += (targetX - f.x) * Math.min(1, dt * 5);
  const zoneY = f.species.zone === 'deep' ? WORLD.waterY + 150 : WORLD.waterY + 52;
  const surfaceY = WORLD.waterY + 16 + Math.sin(g.time * 9) * 7;
  f.y += (((fight.distance < 0.34 ? surfaceY : zoneY)) - f.y) * Math.min(1, dt * 2.6);
  f.facing = fight.phase === 'surge' ? 1 : -1;
  if (g.rand() < dt * 6 && fight.distance < 0.5) splash(g, f.x, WORLD.waterY, 3, 80);

  if (fight.tension > rod.tensionLimit) {
    fight.overT += dt;
    if (fight.overT > 0.75) {
      sfx.lineSnap();
      say(g, `Line snapped! The ${f.species.name} took the ${baitById(g.baitId).name} with it.`, 3.4);
      endCast(g);
      return;
    }
  } else {
    fight.overT = Math.max(0, fight.overT - dt * 2);
  }
  if (fight.tension < 0.05 && fight.phase !== 'surge') {
    fight.slackT += dt;
    if (fight.slackT > 3) {
      say(g, `Slack line — the hook fell out. The ${f.species.name} is gone.`, 3.4);
      endCast(g);
      return;
    }
  } else {
    fight.slackT = 0;
  }
  if (fight.distance <= 0.03) landFish(g);
}

export function landFish(g) {
  const f = g.fish;
  const coins = catchValueCoins(f.species, f.kg);
  const entry = recordCatch(g.log, f.species, f.kg, coins, clockLabel(g.dayMinutes));
  g.coins += coins;
  g.landed = { species: f.species, kg: f.kg, coins, entry };
  g.mode = 'landed';
  sfx.fishLanded();
  sfx.coinClink();
  splash(g, WORLD.dockEdgeX + 30, WORLD.waterY, 26, 160);
  for (let i = 0; i < 14; i++) {
    g.particles.push({
      kind: 'spark', x: WORLD.dockEdgeX + 10, y: WORLD.waterY - 60,
      vx: (g.rand() - 0.3) * 160, vy: -40 - g.rand() * 130, life: 0.9, t: 0,
    });
  }
}

export function endCast(g) {
  g.fish = null;
  g.fight = null;
  g.lure = null;
  g.mode = 'aim';
}
