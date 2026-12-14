// Rendering: sky, water, the visible tide current, dock and fisher, and every
// panel. The interface lives in the sky and on the right-hand board so the
// water — where the game happens — stays clear. The current is drawn as a
// bright band with moving chevrons: you can see the tide carry your lure.

import { drawFish, speciesById } from './fish-species.js';
import { SPOTS, spotById, tideAt, clockLabel, sunArc } from './tide-and-spots.js';
import { BAITS, RODS, baitById, rodById, dayGrade } from './day-log-shop.js';
import { WORLD, zoneAtY } from './cast-and-reel.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';
export const LAYOUT = {
  spotTab: (i) => ({ x: 18 + i * 168, y: 52, w: 160, h: 34 }),
  baitPill: (i) => ({ x: 18 + i * 168, y: 128, w: 160, h: 32 }),
  shopRodRow: (i) => ({ x: 150, y: 196 + i * 74, w: 560, h: 66 }),
  shopBaitRow: (i) => ({ x: 150, y: 440 + i * 46, w: 560, h: 40 }),
};

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pill(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, g) {
  const spot = spotById(g.spotId);
  const tide = tideAt(g.dayMinutes);
  drawSky(ctx, g, spot);
  drawBackdrop(ctx, g, spot);
  drawWater(ctx, g, spot, tide);
  drawAmbientFish(ctx, g);
  drawDockAndFisher(ctx, g);
  drawLineAndLure(ctx, g);
  if (g.fish) drawHookedOrBitingFish(ctx, g);
  drawParticles(ctx, g);
  drawHud(ctx, g, spot, tide);
  drawDayLogPanel(ctx, g);
  drawModePrompt(ctx, g, tide);
  if (g.messageT > 0 && g.message) drawToast(ctx, g);
  if (g.mode === 'landed') drawLandedCard(ctx, g);
  if (g.mode === 'shop') drawShopOverlay(ctx, g);
  if (g.mode === 'dayend') drawDayEndCard(ctx, g);
}

function drawSky(ctx, g, spot) {
  const arc = sunArc(g.dayMinutes);
  const dusk = Math.max(0, (arc - 0.72) / 0.28);
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.waterY);
  grad.addColorStop(0, lerpColor(spot.sky[0], '#5b7fb8', dusk * 0.7));
  grad.addColorStop(1, lerpColor(spot.sky[1], '#ffb36b', dusk));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.panelX, WORLD.waterY);
  // Sun travelling its arc; low and orange near dusk.
  const sunX = 120 + arc * 700;
  const sunY = 300 - Math.sin(arc * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.35, 'rgba(255,214,110,0.55)');
  glow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = lerpColor('#fff3b0', '#ff9a3c', dusk);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + g.time * (4 + i)) % 1080) - 70;
    const cy = 56 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 24], [-34, 8, 22], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Distant headland hills.
  ctx.fillStyle = lerpColor('#5e9e8f', '#4a6b7a', dusk * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, WORLD.waterY);
  ctx.quadraticCurveTo(180, 300, 380, 372);
  ctx.quadraticCurveTo(560, 322, 740, 378);
  ctx.quadraticCurveTo(860, 348, WORLD.panelX, 384);
  ctx.lineTo(WORLD.panelX, WORLD.waterY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, WORLD.waterY);
  ctx.quadraticCurveTo(240, 336, 470, 388);
  ctx.quadraticCurveTo(700, 352, WORLD.panelX, 392);
  ctx.lineTo(WORLD.panelX, WORLD.waterY);
  ctx.closePath(); ctx.fill();
}

function drawBackdrop(ctx, g, spot) {
  const wy = WORLD.waterY;
  if (spot.backdrop === 'lighthouse') {
    // Striped lighthouse on rocks at the far end of the cast.
    ctx.fillStyle = '#6b7a82';
    ctx.beginPath();
    ctx.moveTo(806, wy); ctx.lineTo(838, wy - 34); ctx.lineTo(906, wy - 30); ctx.lineTo(940, wy);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#e8eef0' : '#d94f3d';
      const y = wy - 34 - i * 30;
      ctx.fillRect(856 - i * 1.5, y - 30, 34 + i * 3, 30);
    }
    ctx.fillStyle = '#33424c';
    ctx.fillRect(852, wy - 206, 42, 24);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(873, wy - 194, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33424c';
    ctx.beginPath();
    ctx.moveTo(846, wy - 206); ctx.lineTo(873, wy - 232); ctx.lineTo(900, wy - 206);
    ctx.closePath(); ctx.fill();
  } else if (spot.backdrop === 'mangrove') {
    for (const [tx, s] of [[812, 1], [884, 0.8]]) {
      ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, wy + 6); ctx.quadraticCurveTo(tx - 6, wy - 70 * s, tx - 22, wy - 118 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx, wy + 6); ctx.quadraticCurveTo(tx + 16, wy - 60 * s, tx + 34, wy - 104 * s); ctx.stroke();
      ctx.fillStyle = '#2f7d4f';
      for (const [dx, dy, r] of [[-26, -132, 44], [30, -118, 40], [2, -158, 46]]) {
        ctx.beginPath(); ctx.arc(tx + dx * s, wy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#3f9e63';
      ctx.beginPath(); ctx.arc(tx - 8 * s, wy - 140 * s, 34 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (spot.backdrop === 'coral') {
    ctx.fillStyle = '#7a8b8f';
    ctx.beginPath();
    ctx.moveTo(828, wy); ctx.quadraticCurveTo(884, wy - 46, WORLD.panelX, wy - 8);
    ctx.lineTo(WORLD.panelX, wy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e87a5a';
    for (const [cx, cy, r] of [[856, wy - 18, 13], [892, wy - 30, 16], [922, wy - 14, 11]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.fill();
    }
  } else {
    // Kelp dock: mooring posts and a bobbing buoy.
    ctx.fillStyle = '#7a5a38';
    for (const px of [700, 800, 892]) ctx.fillRect(px, wy - 44, 12, 52);
    const bob = Math.sin(g.time * 2.2) * 4;
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(756, wy - 8 + bob, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(740, wy - 14 + bob, 32, 9);
  }
}

function drawWater(ctx, g, spot, tide) {
  const wy = WORLD.waterY;
  const grad = ctx.createLinearGradient(0, wy, 0, WORLD.H);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(1, spot.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, wy, WORLD.panelX, WORLD.H - wy);

  // Sun rays slanting into the water.
  ctx.fillStyle = 'rgba(255,246,200,0.10)';
  for (let i = 0; i < 4; i++) {
    const rx = 300 + i * 170 + Math.sin(g.time * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, wy); ctx.lineTo(rx + 54, wy); ctx.lineTo(rx + 130, WORLD.H); ctx.lineTo(rx + 40, WORLD.H);
    ctx.closePath(); ctx.fill();
  }

  // The tide current: a bright band with chevrons streaming the way the
  // water moves. Slack water shows a calm dotted band instead.
  const bandY = wy + 34;
  const bandH = 118;
  const flow = tide.flow;
  ctx.fillStyle = `rgba(190,245,255,${0.10 + Math.abs(flow) * 0.16})`;
  ctx.fillRect(216, bandY, WORLD.panelX - 216, bandH);
  ctx.strokeStyle = 'rgba(220,250,255,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 12]);
  ctx.beginPath(); ctx.moveTo(216, bandY); ctx.lineTo(WORLD.panelX, bandY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(216, bandY + bandH); ctx.lineTo(WORLD.panelX, bandY + bandH); ctx.stroke();
  ctx.setLineDash([]);
  if (Math.abs(flow) > 0.12) {
    const dir = Math.sign(flow);
    const speed = 26 + Math.abs(flow) * 90;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + Math.abs(flow) * 0.5})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let row = 0; row < 3; row++) {
      const cy = bandY + 26 + row * 36;
      for (let i = 0; i < 7; i++) {
        const span = WORLD.panelX - 250;
        let cx = 240 + ((i * 118 + g.time * speed * dir) % span + span) % span;
        ctx.beginPath();
        ctx.moveTo(cx - dir * 13, cy - 11);
        ctx.lineTo(cx + dir * 13, cy);
        ctx.lineTo(cx - dir * 13, cy + 11);
        ctx.stroke();
      }
    }
  }

  // Depth zone labels down the left edge of the water.
  const zones = [['SURFACE', wy + 34], ['MID', wy + 122], ['DEEP', wy + 212]];
  for (const [label, zy] of zones) {
    pill(ctx, 222, zy - 13, 86, 26, 'rgba(6,48,66,0.55)');
    text(ctx, label, 265, zy + 1, 14, '#dff6ff', 'center');
  }

  // Kelp / coral silhouettes along the bottom, by spot.
  if (spot.backdrop === 'kelp' || spot.backdrop === 'mangrove') {
    ctx.strokeStyle = 'rgba(18,90,64,0.75)';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const kx = 300 + i * 76;
      const sway = Math.sin(g.time * 1.3 + i * 1.7) * 12;
      ctx.beginPath();
      ctx.moveTo(kx, WORLD.H);
      ctx.quadraticCurveTo(kx + sway, WORLD.H - 70, kx + sway * 1.6, WORLD.H - 128 - (i % 3) * 26);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const cx = 330 + i * 82;
      ctx.fillStyle = i % 2 ? 'rgba(232,122,90,0.8)' : 'rgba(217,95,67,0.8)';
      ctx.beginPath(); ctx.arc(cx, WORLD.H - 6, 30 + (i % 3) * 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(242,194,48,0.75)';
      ctx.beginPath(); ctx.arc(cx + 26, WORLD.H - 4, 17, Math.PI, 0); ctx.fill();
    }
  }

  // Surface waves and sparkle.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= WORLD.panelX; x += 16) {
    const y = wy + Math.sin(x * 0.045 + g.time * 2.6) * 3.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const sx = 240 + ((i * 173 + Math.floor(g.time * 2) * 37) % 690);
    const sy = wy + 12 + ((i * 61) % 130);
    ctx.fillRect(sx, sy, 14 + (i % 3) * 7, 3);
  }
}

function drawAmbientFish(ctx, g) {
  for (const a of g.ambient) {
    drawFish(ctx, a.species, a.x, a.y, a.size, a.facing, a.wiggle, 0.8);
  }
}

function rodTip(g) {
  const tension = g.mode === 'fight' && g.fight ? g.fight.tension : 0;
  const bend = Math.min(1.2, tension);
  return {
    x: WORLD.rodTipX + bend * 26,
    y: WORLD.rodTipY + bend * 74 + Math.sin(g.time * 2) * 2,
  };
}

function drawDockAndFisher(ctx, g) {
  const wy = WORLD.waterY;
  // Dock planks and posts.
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(0, wy - 14, WORLD.dockEdgeX + 26, 16);
  ctx.fillStyle = '#a1764a';
  for (let x = 4; x < WORLD.dockEdgeX + 20; x += 34) ctx.fillRect(x, wy - 14, 28, 5);
  ctx.fillStyle = '#6e4c2a';
  ctx.fillRect(28, wy, 16, 120);
  ctx.fillRect(176, wy, 16, 140);
  // Bucket with the day's catch tails sticking out.
  const bx = 52, by = wy - 14;
  ctx.fillStyle = '#3f7f9e';
  ctx.beginPath();
  ctx.moveTo(bx - 26, by - 44); ctx.lineTo(bx + 26, by - 44);
  ctx.lineTo(bx + 20, by); ctx.lineTo(bx - 20, by);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c5f7e';
  ctx.fillRect(bx - 28, by - 50, 56, 9);
  const tails = Math.min(4, g.log.catches.length);
  for (let i = 0; i < tails; i++) {
    const entry = g.log.catches[g.log.catches.length - 1 - i];
    const sp = speciesById(entry.speciesId);
    ctx.save();
    ctx.translate(bx - 14 + i * 10, by - 52);
    ctx.rotate(-0.5 + i * 0.32 + Math.sin(g.time * 6 + i * 2) * 0.12);
    ctx.fillStyle = sp.colors.fin;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-9, -24); ctx.lineTo(3, -17); ctx.lineTo(12, -25);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Crate.
  ctx.fillStyle = '#b0834f';
  ctx.fillRect(196, wy - 46, 40, 32);
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 3;
  ctx.strokeRect(196, wy - 46, 40, 32);
  ctx.beginPath(); ctx.moveTo(196, wy - 46); ctx.lineTo(236, wy - 14); ctx.stroke();

  // Fisher: boots, legs, shirt, arms on the rod, straw hat.
  const fx = WORLD.fisherX;
  const feetY = wy - 14;
  const lean = g.mode === 'fight' && g.fight ? Math.min(0.16, g.fight.tension * 0.13) : 0.03;
  ctx.save();
  ctx.translate(fx, feetY);
  ctx.rotate(-lean * 0.4);
  ctx.fillStyle = '#37474f';
  ctx.fillRect(-16, -58, 13, 52);
  ctx.fillRect(4, -58, 13, 52);
  ctx.fillStyle = '#263238';
  ctx.fillRect(-19, -9, 20, 9);
  ctx.fillRect(2, -9, 20, 9);
  ctx.fillStyle = '#e8873a';
  roundRect(ctx, -19, -118, 40, 64, 12); ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.fillRect(-19, -74, 40, 9);
  // Head and hat.
  ctx.fillStyle = '#e8a87c';
  ctx.beginPath(); ctx.arc(2, -134, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(10, -136, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(9, -126, 6, 0.2, 1.7); ctx.stroke();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath(); ctx.ellipse(2, -146, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -148, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(-14, -152, 32, 6);
  ctx.restore();

  // Rod: handle in both hands, blank bending under tension.
  const tip = rodTip(g);
  const handX = fx + 34, handY = feetY - 96;
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx + 8, feetY - 84); ctx.lineTo(handX + 16, handY - 6); ctx.stroke();
  const rodColor = g.rodId === 'tideglass' ? '#2e9e8f' : g.rodId === 'carbon' ? '#263238' : '#a1764a';
  ctx.strokeStyle = rodColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  const bendAmt = g.mode === 'fight' && g.fight ? g.fight.tension : 0.08;
  ctx.quadraticCurveTo(
    handX + (tip.x - handX) * 0.55, handY + (tip.y - handY) * 0.55 - 26 + bendAmt * 58,
    tip.x, tip.y,
  );
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath(); ctx.arc(handX + 8, handY + 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath(); ctx.arc(handX + 8, handY + 12, 4.5, 0, Math.PI * 2); ctx.fill();
  // Arms to the handle.
  ctx.strokeStyle = '#e8873a';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(fx + 12, feetY - 106); ctx.lineTo(handX - 2, handY + 2); ctx.stroke();
  ctx.strokeStyle = '#e8a87c';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(handX - 14, handY + 4); ctx.lineTo(handX + 4, handY - 2); ctx.stroke();
}

function lineTarget(g) {
  if (g.mode === 'fight' && g.fish) {
    return { x: g.fish.x + g.fish.facing * 30, y: g.fish.y - 4 };
  }
  if (g.lure) return { x: g.lure.x, y: g.lure.y };
  return null;
}

function drawLineAndLure(ctx, g) {
  const tip = rodTip(g);
  const target = lineTarget(g);
  if (!target) {
    // Idle line hanging from the tip with the bait ready.
    ctx.strokeStyle = 'rgba(240,248,250,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16, tip.y + 66, tip.x + 8, tip.y + 116 + Math.sin(g.time * 2.4) * 4);
    ctx.stroke();
    drawBait(ctx, g.baitId, tip.x + 8, tip.y + 122 + Math.sin(g.time * 2.4) * 4);
    return;
  }
  const tension = g.mode === 'fight' && g.fight ? g.fight.tension : 0.25;
  const sag = Math.max(0, 46 * (1 - tension));
  const shake = tension > 0.75 ? Math.sin(g.time * 46) * 2.2 : 0;
  ctx.strokeStyle = tension > 0.85 ? '#ffd9d9' : 'rgba(245,250,252,0.95)';
  ctx.lineWidth = tension > 0.6 ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(
    (tip.x + target.x) / 2 + shake, (tip.y + target.y) / 2 + sag,
    target.x, target.y,
  );
  ctx.stroke();
  if (g.mode !== 'fight') drawBait(ctx, g.baitId, target.x, target.y);
}

function drawBait(ctx, baitId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (baitId === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(140,255,190,0.95)');
    glow.addColorStop(1, 'rgba(140,255,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-32, -32, 64, 64);
    ctx.fillStyle = '#37e08b';
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8fff2';
    ctx.beginPath(); ctx.arc(7, -2, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (baitId === 'shrimp') {
    ctx.strokeStyle = '#f08a6b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0.4, 4.6); ctx.stroke();
    ctx.strokeStyle = '#d96a4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(18, -14); ctx.stroke();
  } else if (baitId === 'squid') {
    ctx.fillStyle = '#e8e3d8';
    ctx.beginPath(); ctx.ellipse(0, 2, 7, 14, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cfc6b4'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 4, 14);
      ctx.quadraticCurveTo(i * 7, 22, i * 5, 28); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#c95f7a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-3, -7, 3, 2);
    ctx.quadraticCurveTo(8, 9, 13, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHookedOrBitingFish(ctx, g) {
  const f = g.fish;
  const size = g.mode === 'fight'
    ? 150 + Math.min(130, f.kg * 11)
    : 96 + Math.min(70, f.kg * 8);
  const tilt = g.mode === 'fight' && f.y < WORLD.waterY + 40
    ? Math.sin(g.time * 7) * 0.22 - 0.12
    : Math.sin(g.time * 3) * 0.06;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(tilt * f.facing);
  ctx.translate(-f.x, -f.y);
  drawFish(ctx, f.species, f.x, f.y, size, f.facing, f.wiggle, 1);
  ctx.restore();

  if (g.mode === 'fight') {
    // Name tag so the catch reads at a glance.
    const label = `${f.species.name} · ${f.kg.toFixed(1)} kg`;
    ctx.font = `bold 21px ${FONT}`;
    const w = ctx.measureText(label).width + 30;
    const lx = Math.max(230, Math.min(WORLD.panelX - w - 12, f.x - w / 2));
    const ly = Math.max(196, f.y - size * 0.62 - 34);
    pill(ctx, lx, ly, w, 36, 'rgba(8,52,72,0.88)', 'rgba(255,255,255,0.65)');
    text(ctx, label, lx + w / 2, ly + 19, 21, '#ffffff', 'center');
  }
  if (f.stage === 'bite') {
    const bounce = Math.abs(Math.sin(g.time * 10)) * 12;
    text(ctx, '!', f.x, f.y - 86 - bounce, 64, '#ffcf3f', 'center');
    ctx.strokeStyle = '#8a4b00'; ctx.lineWidth = 2;
    ctx.font = `bold 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeText('!', f.x, f.y - 86 - bounce);
  } else if (f.stage === 'nibble') {
    text(ctx, '· · ·', f.x, f.y - 64, 30, 'rgba(255,255,255,0.9)', 'center');
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    const a = Math.max(0, 1 - p.t / p.life);
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(225,248,255,${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.8})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,207,63,${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHud(ctx, g, spot, tide) {
  text(ctx, 'TIDEBOUND', 20, 28, 34, '#08344a');
  // Subtitle sits after the measured title width so it never overlaps the
  // title, whatever font the browser falls back to.
  ctx.font = `bold 34px ${FONT}`;
  const subtitleX = 20 + ctx.measureText('TIDEBOUND').width + 16;
  text(ctx, 'ride the tide to the fish', subtitleX, 30, 17, 'rgba(8,52,74,0.75)', 'left', 'normal');
  // Spot tabs.
  SPOTS.forEach((s, i) => {
    const r = LAYOUT.spotTab(i);
    const active = s.id === g.spotId;
    pill(ctx, r.x, r.y, r.w, r.h, active ? '#08344a' : 'rgba(255,255,255,0.82)', active ? '#ffcf3f' : 'rgba(8,52,74,0.35)');
    text(ctx, `${i + 1} ${s.name}`, r.x + r.w / 2, r.y + r.h / 2 + 1, 16.5, active ? '#ffffff' : '#08344a', 'center');
  });
  // Clock + tide gauge.
  const tideLabel = tide.phase === 'flood' ? 'FLOOD ▶▶' : tide.phase === 'ebb' ? '◀◀ EBB' : 'SLACK WATER';
  pill(ctx, 18, 94, 330, 30, 'rgba(8,52,74,0.88)');
  text(ctx, `${clockLabel(g.dayMinutes)}   ${tideLabel}`, 34, 110, 19, '#ffffff');
  const turnH = Math.floor(tide.minutesToTurn / 60);
  const turnM = tide.minutesToTurn % 60;
  text(ctx, `turns in ${turnH}h ${String(turnM).padStart(2, '0')}m`, 338, 110, 15, '#bfe9f5', 'right', 'normal');
  text(ctx, spot.note, 366, 110, 15.5, 'rgba(8,52,74,0.85)', 'left', 'italic');
  // Bait pills with stock.
  BAITS.forEach((b, i) => {
    const r = LAYOUT.baitPill(i);
    const active = b.id === g.baitId;
    const stock = g.baitStock[b.id];
    pill(ctx, r.x, r.y, r.w, r.h, active ? '#ffcf3f' : 'rgba(255,255,255,0.82)', active ? '#8a4b00' : 'rgba(8,52,74,0.35)');
    text(ctx, `${b.name} ×${stock}`, r.x + r.w / 2, r.y + r.h / 2 + 1, 16.5, stock > 0 ? '#08344a' : '#b03a2e', 'center');
  });
  text(ctx, rodById(g.rodId).name, 20, 178, 16, 'rgba(8,52,74,0.9)');
}

function drawDayLogPanel(ctx, g) {
  const x = WORLD.panelX;
  ctx.fillStyle = '#f7ecd2';
  ctx.fillRect(x, 0, WORLD.W - x, WORLD.H);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(x, 0, 8, WORLD.H);
  const px = x + 26;
  const pw = WORLD.W - x - 48;
  text(ctx, 'DAY LOG', px, 34, 27, '#5d4037');
  text(ctx, `Day ${g.day}`, x + WORLD.W - x - 24, 34, 18, '#8a6238', 'right');
  // Caught count + day value: the two numbers the day is judged by.
  roundRect(ctx, px, 56, pw, 92, 14);
  ctx.fillStyle = '#08344a'; ctx.fill();
  text(ctx, `Caught ${g.log.catches.length}`, px + 18, 86, 30, '#ffffff');
  text(ctx, `${g.log.totalCoins} coins`, px + 18, 122, 27, '#ffcf3f');
  text(ctx, 'day value', px + pw - 16, 122, 15, '#bfe9f5', 'right', 'normal');
  // Catch rows, newest last, like a harbour ledger.
  let y = 176;
  const rows = g.log.catches.slice(-9);
  if (!rows.length) {
    text(ctx, 'No fish yet — the tide', px, y, 17, '#8a7a5c', 'left', 'normal');
    text(ctx, 'is waiting.', px, y + 26, 17, '#8a7a5c', 'left', 'normal');
    y += 60;
  }
  for (const entry of rows) {
    const sp = speciesById(entry.speciesId);
    ctx.fillStyle = sp.colors.back;
    ctx.beginPath(); ctx.arc(px + 9, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sp.colors.fin;
    ctx.beginPath();
    ctx.moveTo(px + 2, y); ctx.lineTo(px - 6, y - 7); ctx.lineTo(px - 6, y + 7);
    ctx.closePath(); ctx.fill();
    text(ctx, entry.name, px + 26, y, 17.5, '#3e2f23');
    text(ctx, `${entry.kg.toFixed(1)}kg`, px + pw - 74, y, 16, '#8a7a5c', 'right', 'normal');
    text(ctx, `${entry.coins}c`, px + pw, y, 17.5, '#b7791f', 'right');
    y += 31;
  }
  if (g.log.best) {
    y += 8;
    ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + pw, y); ctx.stroke();
    text(ctx, `Best: ${g.log.best.name} ${g.log.best.kg.toFixed(1)}kg · ${g.log.best.coins}c`, px, y + 24, 16.5, '#5d4037');
    y += 48;
  }
  // Wallet + shop hint pinned to the bottom of the board.
  roundRect(ctx, px, WORLD.H - 118, pw, 94, 14);
  ctx.fillStyle = '#fff8e6'; ctx.fill();
  ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `Wallet ${g.coins} coins`, px + 16, WORLD.H - 92, 20, '#5d4037');
  text(ctx, 'B — tackle shop', px + 16, WORLD.H - 58, 18, '#14666b');
  text(ctx, `${baitById(g.baitId).name} ×${g.baitStock[g.baitId]} · ${rodById(g.rodId).name}`, px + 16, WORLD.H - 32, 14.5, '#8a7a5c', 'left', 'normal');
}

function drawModePrompt(ctx, g, tide) {
  const cx = WORLD.panelX / 2;
  if (g.mode === 'aim') {
    pill(ctx, cx - 330, WORLD.H - 52, 660, 40, 'rgba(8,52,74,0.88)');
    text(ctx, 'Hold SPACE / mouse to charge the cast · 1–4 spot · Q bait · B shop', cx, WORLD.H - 31, 18, '#ffffff', 'center');
  } else if (g.mode === 'charge') {
    const w = 520;
    pill(ctx, cx - w / 2 - 14, WORLD.H - 66, w + 28, 54, 'rgba(8,52,74,0.9)');
    text(ctx, 'CAST POWER', cx - w / 2, WORLD.H - 48, 15, '#bfe9f5');
    roundRect(ctx, cx - w / 2, WORLD.H - 38, w, 18, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    grad.addColorStop(0, '#37e08b'); grad.addColorStop(0.7, '#ffcf3f'); grad.addColorStop(1, '#ff6b4a');
    roundRect(ctx, cx - w / 2, WORLD.H - 38, w * g.power, 18, 9);
    ctx.fillStyle = grad; ctx.fill();
    text(ctx, 'release to cast', cx + w / 2, WORLD.H - 48, 15, '#ffffff', 'right', 'normal');
  } else if (g.mode === 'drift' && g.lure) {
    const zone = zoneAtY(g.lure.y).toUpperCase();
    const arrow = tide.phase === 'flood' ? '▶▶' : tide.phase === 'ebb' ? '◀◀' : '·';
    pill(ctx, cx - 330, WORLD.H - 52, 660, 40, 'rgba(8,52,74,0.88)');
    const label = g.fish && g.fish.stage === 'bite'
      ? 'STRIKE! Press SPACE now!'
      : `${zone} zone · tide ${arrow} · ↑↓ depth · SPACE jig/strike · R reel in`;
    text(ctx, label, cx, WORLD.H - 31, 18.5, g.fish && g.fish.stage === 'bite' ? '#ffcf3f' : '#ffffff', 'center');
  } else if (g.mode === 'fight' && g.fight) {
    const rod = rodById(g.rodId);
    const w = 560;
    pill(ctx, cx - w / 2 - 16, WORLD.H - 78, w + 32, 66, 'rgba(8,52,74,0.92)');
    const phase = g.fight.phase;
    const label = phase === 'surge' ? 'SURGE — RELEASE!' : phase === 'telegraph' ? 'It is about to run…' : 'REEL! Hold SPACE';
    text(ctx, 'LINE TENSION', cx - w / 2, WORLD.H - 58, 15, '#bfe9f5');
    text(ctx, label, cx + w / 2, WORLD.H - 58, 19, phase === 'surge' ? '#ff8a75' : '#ffcf3f', 'right');
    roundRect(ctx, cx - w / 2, WORLD.H - 44, w, 20, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
    const frac = Math.min(1, g.fight.tension / 1.45);
    const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    grad.addColorStop(0, '#37e08b'); grad.addColorStop(0.55, '#ffcf3f'); grad.addColorStop(1, '#ff4a3d');
    roundRect(ctx, cx - w / 2, WORLD.H - 44, w * frac, 20, 10);
    ctx.fillStyle = grad; ctx.fill();
    const limitX = cx - w / 2 + w * (rod.tensionLimit / 1.45);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(limitX - 2, WORLD.H - 50, 4, 32);
    text(ctx, 'snap', limitX, WORLD.H - 58 + 34, 12, '#ffffff', 'center', 'normal');
  }
}

function drawToast(ctx, g) {
  ctx.font = `bold 19px ${FONT}`;
  const w = Math.min(820, ctx.measureText(g.message).width + 44);
  const cx = WORLD.panelX / 2;
  pill(ctx, cx - w / 2, 196, w, 42, 'rgba(255,248,230,0.95)', 'rgba(138,98,56,0.6)');
  text(ctx, g.message, cx, 218, 19, '#4a3620', 'center');
}

function drawLandedCard(ctx, g) {
  const { species, kg, coins } = g.landed;
  const cx = WORLD.panelX / 2;
  roundRect(ctx, cx - 300, 150, 600, 330, 22);
  ctx.fillStyle = 'rgba(255,248,230,0.97)'; ctx.fill();
  ctx.strokeStyle = '#b7791f'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'LANDED!', cx, 192, 34, '#b7791f', 'center');
  drawFish(ctx, species, cx, 292, 300, 1, g.time * 6, 1);
  text(ctx, `${species.name} · ${kg.toFixed(1)} kg`, cx, 388, 30, '#08344a', 'center');
  text(ctx, `+${coins} coins  ·  Caught ${g.log.catches.length}  ·  Day value ${g.log.totalCoins}c`, cx, 428, 20, '#14666b', 'center');
  text(ctx, 'SPACE — keep fishing', cx, 460, 17, '#8a7a5c', 'center', 'normal');
}

function drawShopOverlay(ctx, g) {
  ctx.fillStyle = 'rgba(6,40,56,0.55)';
  ctx.fillRect(0, 0, WORLD.panelX, WORLD.H);
  roundRect(ctx, 120, 66, 640, 596, 20);
  ctx.fillStyle = '#fff8e6'; ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'TACKLE SHOP', 150, 104, 32, '#5d4037');
  text(ctx, `Wallet ${g.coins} coins`, 730, 104, 21, '#b7791f', 'right');
  text(ctx, 'Rods change the cast: reach, tension limit, reel speed. Click a row to buy / equip.', 150, 138, 16, '#8a7a5c', 'left', 'normal');
  RODS.forEach((rod, i) => {
    const r = LAYOUT.shopRodRow(i);
    const owned = g.ownedRods.includes(rod.id);
    const equipped = g.rodId === rod.id;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = equipped ? '#e6f4ea' : '#ffffff'; ctx.fill();
    ctx.strokeStyle = equipped ? '#2e9e6b' : '#d8c49a'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, rod.name, r.x + 18, r.y + 22, 21, '#08344a');
    text(ctx, `${rod.note} · reach ${Math.round(rod.reach * 100)}% · line ${Math.round(rod.tensionLimit * 100)}%`, r.x + 18, r.y + 48, 15.5, '#8a7a5c', 'left', 'normal');
    const tag = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `${rod.price} coins`;
    text(ctx, tag, r.x + r.w - 18, r.y + 32, 19, equipped ? '#2e9e6b' : '#b7791f', 'right');
  });
  text(ctx, 'Bait (one piece per cast)', 150, 424, 19, '#5d4037');
  BAITS.forEach((bait, i) => {
    const r = LAYOUT.shopBaitRow(i);
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `${bait.name} ×${bait.pack}`, r.x + 18, r.y + 21, 18.5, '#08344a');
    text(ctx, bait.note, r.x + 210, r.y + 21, 15, '#8a7a5c', 'left', 'normal');
    text(ctx, `stock ${g.baitStock[bait.id]} · ${bait.price}c`, r.x + r.w - 18, r.y + 21, 17, '#b7791f', 'right');
  });
  text(ctx, 'B or ESC — back to the dock', 440, 640, 16, '#8a7a5c', 'center', 'normal');
}

function drawDayEndCard(ctx, g) {
  const cx = WORLD.panelX / 2;
  ctx.fillStyle = 'rgba(6,40,56,0.45)';
  ctx.fillRect(0, 0, WORLD.panelX, WORLD.H);
  roundRect(ctx, cx - 310, 128, 620, 420, 22);
  ctx.fillStyle = '#fff8e6'; ctx.fill();
  ctx.strokeStyle = '#b7791f'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, `DAY ${g.day} — LINES OUT`, cx, 178, 32, '#5d4037', 'center');
  if (g.log.best) {
    drawFish(ctx, speciesById(g.log.best.speciesId), cx, 268, 260, 1, g.time * 5, 1);
    text(ctx, `Best catch: ${g.log.best.name} ${g.log.best.kg.toFixed(1)} kg · ${g.log.best.coins}c`, cx, 352, 21, '#08344a', 'center');
  }
  text(ctx, `Caught ${g.log.catches.length} fish · Day value ${g.log.totalCoins} coins`, cx, 396, 24, '#14666b', 'center');
  text(ctx, dayGrade(g.log), cx, 436, 18, '#8a7a5c', 'center', 'italic');
  text(ctx, `Wallet ${g.coins} coins — spend it in the shop (B)`, cx, 474, 17, '#5d4037', 'center', 'normal');
  text(ctx, 'SPACE — start the next day', cx, 514, 18, '#b7791f', 'center');
}
