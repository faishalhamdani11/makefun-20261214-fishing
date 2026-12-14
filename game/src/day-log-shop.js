// The day log and the tackle shop: what the day was worth, and what you spend
// it on. Coins come only from fish in the log; bait is spent one piece per
// cast, and a better rod genuinely changes the cast — longer reach into the
// current, a higher tension limit before the line snaps, a faster reel.

export const BAITS = [
  { id: 'worm', name: 'Worm', price: 2, pack: 5, note: 'Sardines, koi at slack water' },
  { id: 'shrimp', name: 'Shrimp', price: 5, pack: 5, note: 'Bass, mackerel, jack' },
  { id: 'squid', name: 'Squid Strip', price: 9, pack: 5, note: 'Snapper, tuna, grouper' },
  { id: 'glow', name: 'Glow Lure', price: 16, pack: 3, note: 'Barracuda, mahi, moonfish' },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, reach: 0.72, tensionLimit: 0.78, reelSpeed: 1.0,
    note: 'Short cast, forgiving line' },
  { id: 'carbon', name: 'Carbon Rod', price: 180, reach: 1.0, tensionLimit: 1.0, reelSpeed: 1.28,
    note: 'Full reach, stronger line' },
  { id: 'tideglass', name: 'Tideglass Rod', price: 450, reach: 1.22, tensionLimit: 1.28, reelSpeed: 1.55,
    note: 'Reads the bite early, hauls hard' },
];

export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}

export function rodById(id) {
  return RODS.find((r) => r.id === id) || RODS[0];
}

export function freshDayLog() {
  return { catches: [], totalCoins: 0, best: null };
}

export function recordCatch(log, species, kg, coins, clock) {
  const entry = { speciesId: species.id, name: species.name, kg, coins, clock };
  log.catches.push(entry);
  log.totalCoins += coins;
  if (!log.best || coins > log.best.coins) log.best = entry;
  return entry;
}

// A one-line verdict for the end-of-day card, from what the log actually holds.
export function dayGrade(log) {
  const n = log.catches.length;
  const v = log.totalCoins;
  if (n === 0) return 'The tide kept its secrets today.';
  if (v >= 900) return 'A legendary tide. The dock will talk about this.';
  if (v >= 550) return 'A rich day — the current was read well.';
  if (v >= 300) return 'A solid day on the water.';
  if (v >= 120) return 'A modest haul. Better bait, better tide?';
  return 'A quiet day. The fish were elsewhere.';
}
