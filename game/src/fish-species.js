// The twelve species of Tidebound. Every fish the game can hook is defined here:
// where it swims (spot + depth zone), what it bites (bait), when it feeds (tide
// phase + time of day), what it weighs, what the day log pays for it, and how it
// fights. drawFish renders each one from its shape and colours, so a tuna, a
// grouper and a golden koi never look like recolours of one another.

export const SPECIES = [
  { id: 'sardine', name: 'Sardine', zone: 'surface', spots: ['kelp', 'mangrove'], baits: ['worm'],
    tide: 'any', time: 'any', kg: [0.1, 0.4], coinsPerKg: 6, strength: 0.25, surgeEvery: 3.4, weight: 30,
    shape: { len: 1.0, hgt: 0.30, tail: 'fork', pattern: 'plain' },
    colors: { back: '#3d7ea6', belly: '#e8f2f4', fin: '#2c5f7e', mark: '#bcd9e4' } },
  { id: 'mackerel', name: 'Mackerel', zone: 'mid', spots: ['kelp', 'lighthouse'], baits: ['shrimp', 'worm'],
    tide: 'flood', time: 'morning', kg: [0.4, 1.2], coinsPerKg: 14, strength: 0.45, surgeEvery: 2.8, weight: 24,
    shape: { len: 1.15, hgt: 0.34, tail: 'fork', pattern: 'bands' },
    colors: { back: '#1f6f8b', belly: '#eef6f2', fin: '#175468', mark: '#0e3d4f' } },
  { id: 'seabass', name: 'Sea Bass', zone: 'mid', spots: ['mangrove', 'kelp'], baits: ['shrimp'],
    tide: 'ebb', time: 'any', kg: [0.8, 3.5], coinsPerKg: 22, strength: 0.65, surgeEvery: 2.6, weight: 20,
    shape: { len: 1.1, hgt: 0.42, tail: 'round', pattern: 'plain' },
    colors: { back: '#5b7d8a', belly: '#f0f3ec', fin: '#415e6a', mark: '#93aeb8' } },
  { id: 'snapper', name: 'Red Snapper', zone: 'deep', spots: ['coral', 'lighthouse'], baits: ['squid', 'shrimp'],
    tide: 'any', time: 'midday', kg: [1.0, 4.5], coinsPerKg: 30, strength: 0.8, surgeEvery: 2.7, weight: 16,
    shape: { len: 1.05, hgt: 0.48, tail: 'round', pattern: 'plain' },
    colors: { back: '#c63d2e', belly: '#f6c9a8', fin: '#9c2a1f', mark: '#e87a5a' } },
  { id: 'jack', name: 'Mangrove Jack', zone: 'mid', spots: ['mangrove'], baits: ['shrimp', 'squid'],
    tide: 'ebb', time: 'afternoon', kg: [1.5, 5.0], coinsPerKg: 34, strength: 0.95, surgeEvery: 2.3, weight: 14,
    shape: { len: 1.1, hgt: 0.46, tail: 'round', pattern: 'bands' },
    colors: { back: '#8a4b2a', belly: '#e8c39a', fin: '#6e3a1f', mark: '#5d2f18' } },
  { id: 'trout', name: 'Coral Trout', zone: 'deep', spots: ['coral'], baits: ['squid', 'glow'],
    tide: 'slack', time: 'any', kg: [1.2, 4.0], coinsPerKg: 40, strength: 0.9, surgeEvery: 2.5, weight: 13,
    shape: { len: 1.08, hgt: 0.44, tail: 'round', pattern: 'spots' },
    colors: { back: '#d95f43', belly: '#f7d9b0', fin: '#b04730', mark: '#3f7f9e' } },
  { id: 'barracuda', name: 'Barracuda', zone: 'surface', spots: ['coral', 'lighthouse'], baits: ['glow'],
    tide: 'any', time: 'midday', kg: [2.0, 7.0], coinsPerKg: 36, strength: 1.05, surgeEvery: 1.9, weight: 11,
    shape: { len: 1.55, hgt: 0.26, tail: 'fork', pattern: 'bands' },
    colors: { back: '#4a6b74', belly: '#e6ece7', fin: '#334e55', mark: '#22383e' } },
  { id: 'mahi', name: 'Mahi-mahi', zone: 'surface', spots: ['lighthouse'], baits: ['glow', 'shrimp'],
    tide: 'flood', time: 'any', kg: [3.0, 9.0], coinsPerKg: 44, strength: 1.15, surgeEvery: 2.1, weight: 10,
    shape: { len: 1.25, hgt: 0.5, tail: 'fork', pattern: 'spots' },
    colors: { back: '#2e9e6b', belly: '#f2d24b', fin: '#1f7a50', mark: '#1b6e8c' } },
  { id: 'tuna', name: 'Yellowfin Tuna', zone: 'mid', spots: ['lighthouse', 'coral'], baits: ['squid', 'glow'],
    tide: 'flood', time: 'any', kg: [5.0, 16.0], coinsPerKg: 52, strength: 1.45, surgeEvery: 2.2, weight: 9,
    shape: { len: 1.3, hgt: 0.44, tail: 'crescent', pattern: 'plain' },
    colors: { back: '#14456e', belly: '#eef3f0', fin: '#f2c230', mark: '#f2c230' } },
  { id: 'grouper', name: 'Giant Grouper', zone: 'deep', spots: ['coral', 'mangrove'], baits: ['squid'],
    tide: 'slack', time: 'any', kg: [6.0, 20.0], coinsPerKg: 48, strength: 1.6, surgeEvery: 3.1, weight: 7,
    shape: { len: 1.05, hgt: 0.58, tail: 'round', pattern: 'spots' },
    colors: { back: '#6b5a3e', belly: '#cbb98f', fin: '#52452e', mark: '#3d3220' } },
  { id: 'koi', name: 'Golden Koi', zone: 'mid', spots: ['mangrove', 'kelp'], baits: ['worm'],
    tide: 'slack', time: 'any', kg: [1.0, 3.0], coinsPerKg: 160, strength: 0.85, surgeEvery: 2.4, weight: 2.2,
    shape: { len: 1.12, hgt: 0.46, tail: 'round', pattern: 'spots' },
    colors: { back: '#f0a51e', belly: '#ffe9b0', fin: '#d9820f', mark: '#c23b22' } },
  { id: 'moonfish', name: 'Moonfish', zone: 'deep', spots: ['lighthouse'], baits: ['glow'],
    tide: 'any', time: 'dusk', kg: [2.0, 6.0], coinsPerKg: 140, strength: 1.1, surgeEvery: 2.0, weight: 2.4,
    shape: { len: 0.95, hgt: 0.72, tail: 'crescent', pattern: 'plain' },
    colors: { back: '#7d8fc9', belly: '#f4f6ff', fin: '#e85d75', mark: '#e85d75' } },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// How much a species wants the lure right now. Zero means it will not bite:
// wrong spot, wrong depth zone, or bait it ignores. Tide and time of day are
// multipliers, so reading the tide gauge genuinely changes what you catch.
export function biteWeight(species, spotId, zone, baitId, tidePhase, dayPart) {
  if (!species.spots.includes(spotId)) return 0;
  if (species.zone !== zone) return 0;
  if (!species.baits.includes(baitId)) return 0;
  let w = species.weight;
  if (species.tide !== 'any') w *= species.tide === tidePhase ? 2.6 : 0.22;
  if (species.time !== 'any') w *= species.time === dayPart ? 2.2 : 0.3;
  if (species.baits[0] === baitId) w *= 1.5;
  return w;
}

export function rollWeightKg(species, rand) {
  const [lo, hi] = species.kg;
  return Math.round((lo + (hi - lo) * Math.pow(rand(), 1.35)) * 10) / 10;
}

export function catchValueCoins(species, kg) {
  return Math.max(1, Math.round(kg * species.coinsPerKg));
}

// Draw one fish centred on (x, y), nose pointing +x when facing is 1.
// size is the body length in pixels; wiggle is the tail-beat phase.
export function drawFish(ctx, species, x, y, size, facing, wiggle, alpha = 1) {
  const { len, hgt, tail, pattern } = species.shape;
  const c = species.colors;
  const L = size * len;
  const H = size * hgt;
  const beat = Math.sin(wiggle) * H * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Tail fin, swept by the beat so a fighting fish visibly thrashes.
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  const tx = -L * 0.46;
  if (tail === 'fork') {
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx - L * 0.24, -H * 0.62 + beat);
    ctx.lineTo(tx - L * 0.15, beat * 0.6);
    ctx.lineTo(tx - L * 0.24, H * 0.62 + beat);
  } else if (tail === 'crescent') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.3, -H * 0.85 + beat, tx - L * 0.1, -H * 0.28 + beat * 0.7);
    ctx.quadraticCurveTo(tx - L * 0.16, beat * 0.6, tx - L * 0.1, H * 0.28 + beat * 0.7);
    ctx.quadraticCurveTo(tx - L * 0.3, H * 0.85 + beat, tx, 0);
  } else {
    ctx.moveTo(tx, -H * 0.3);
    ctx.quadraticCurveTo(tx - L * 0.3, -H * 0.55 + beat, tx - L * 0.3, beat);
    ctx.quadraticCurveTo(tx - L * 0.3, H * 0.55 + beat, tx, H * 0.3);
  }
  ctx.closePath();
  ctx.fill();

  // Dorsal fin along the back, swept toward the tail.
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.4);
  ctx.quadraticCurveTo(-L * 0.04, -H * 0.78, L * 0.16, -H * 0.44);
  ctx.quadraticCurveTo(-L * 0.02, -H * 0.32, -L * 0.22, -H * 0.4);
  ctx.fill();

  // Body: dark back fading to a pale belly, the way fish countershade.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, c.back);
  grad.addColorStop(0.55, c.back);
  grad.addColorStop(0.78, c.belly);
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.28, -H * 0.52, -L * 0.05, -H * 0.46);
  ctx.quadraticCurveTo(-L * 0.38, -H * 0.34, tx, -H * 0.14);
  ctx.lineTo(tx, H * 0.14);
  ctx.quadraticCurveTo(-L * 0.38, H * 0.36, -L * 0.02, H * 0.46);
  ctx.quadraticCurveTo(L * 0.3, H * 0.5, L * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,40,55,0.35)';
  ctx.lineWidth = Math.max(1, size * 0.012);
  ctx.stroke();

  // Pattern clipped to the body: bands, spots, or clean countershading.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = c.mark;
  if (pattern === 'bands') {
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = L * (0.28 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(bx, -H * 0.08, L * 0.045, H * 0.52, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'spots') {
    ctx.globalAlpha = alpha * 0.8;
    const spots = [[0.3, -0.18], [0.12, 0.05], [-0.05, -0.22], [-0.2, 0.1], [0.22, 0.22], [-0.32, -0.12], [0.02, -0.02]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(L * sx, H * sy, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lateral line and gill curve.
  ctx.globalAlpha = alpha * 0.5;
  ctx.strokeStyle = c.mark;
  ctx.lineWidth = Math.max(1, size * 0.014);
  ctx.beginPath();
  ctx.moveTo(L * 0.34, H * 0.02);
  ctx.quadraticCurveTo(0, H * 0.1, tx + L * 0.04, beat * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.42, -1.15, 1.15);
  ctx.stroke();
  ctx.restore();

  // Pectoral fin, eye, mouth.
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.22, H * 0.18);
  ctx.quadraticCurveTo(L * 0.05, H * 0.55 + beat * 0.5, L * 0.3, H * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.36, -H * 0.14, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(L * 0.375, -H * 0.14, size * 0.026, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,40,55,0.55)';
  ctx.lineWidth = Math.max(1, size * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.47, H * 0.06, size * 0.05, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}
