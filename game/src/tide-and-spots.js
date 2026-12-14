// Spots, the day clock and the tide. The tide is the game's engine: it turns
// twice a day, and while it floods or ebbs the current physically carries your
// lure across the depth zones. Where the lure ends up — and which species is
// feeding in that water at that hour — is decided here, not by a dice roll
// behind a "wait for bite" timer.

export const DAY_START_MIN = 360; // 06:00
export const DAY_END_MIN = 1080; // 18:00, lines out

export const SPOTS = [
  { id: 'kelp', name: 'Kelp Dock', depth: 0.45, currentMul: 0.55, backdrop: 'kelp',
    sky: ['#7ec8e8', '#cdeffb'], water: ['#2e9db8', '#166b8c'], note: 'Shallow, gentle drift. Sardines and bass.' },
  { id: 'mangrove', name: 'Mangrove Bend', depth: 0.65, currentMul: 1.15, backdrop: 'mangrove',
    sky: ['#8fd0dd', '#e6f6d8'], water: ['#2a9d8f', '#14666b'], note: 'The ebb rips past the roots. Jacks hunt it.' },
  { id: 'coral', name: 'Coral Drop', depth: 0.85, currentMul: 0.7, backdrop: 'coral',
    sky: ['#6fc3e7', '#d8f3ff'], water: ['#1f8fb5', '#0d527a'], note: 'Deep ledge, slack pools. Trout and grouper.' },
  { id: 'lighthouse', name: 'Lighthouse Deep', depth: 1.0, currentMul: 1.35, backdrop: 'lighthouse',
    sky: ['#79bfe8', '#ffe9c4'], water: ['#1b7fae', '#0a4470'], note: 'The flood runs hard here. Tuna ride it in.' },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// One full tide cycle is six game hours: flood (current pushes right, into the
// bay), a slack pause, ebb (current pulls left, out to sea), slack again.
export function tideAt(dayMinutes) {
  const cycle = ((dayMinutes - DAY_START_MIN) % 360 + 360) % 360;
  const angle = (cycle / 360) * Math.PI * 2;
  const flow = Math.sin(angle); // +1 strongest flood, -1 strongest ebb
  let phase = 'slack';
  if (flow > 0.35) phase = 'flood';
  else if (flow < -0.35) phase = 'ebb';
  // Minutes until the flow next crosses zero and the tide turns around.
  const minutesToTurn = Math.round((Math.floor(cycle / 180) + 1) * 180 - cycle);
  return { phase, flow, minutesToTurn };
}

// Current speed in pixels per second at a spot, signed: positive drifts the
// lure right (flood), negative drags it back toward the dock (ebb).
export function currentPxPerSec(spot, tide) {
  return tide.flow * 46 * spot.currentMul;
}

export function dayPartAt(dayMinutes) {
  if (dayMinutes < 600) return 'morning';
  if (dayMinutes < 840) return 'midday';
  if (dayMinutes < 1020) return 'afternoon';
  return 'dusk';
}

export function clockLabel(dayMinutes) {
  const h = Math.floor(dayMinutes / 60);
  const m = Math.floor(dayMinutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Sun position 0..1 across the day, for sky colour and light.
export function sunArc(dayMinutes) {
  return Math.min(1, Math.max(0, (dayMinutes - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN)));
}
