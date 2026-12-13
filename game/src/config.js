export const DAY_SECONDS = 180;

export const SPOTS = [
  {
    id: "reed",
    name: "Reed Shallows",
    short: "Reeds",
    depth: "0.8 m",
    biteRate: 1.25,
    description: "Warm edges, quick bites, small bright fish.",
    accent: "#7ee0a3",
  },
  {
    id: "channel",
    name: "Lantern Channel",
    short: "Channel",
    depth: "3.4 m",
    biteRate: 1.0,
    description: "A slow current under the pier lamps.",
    accent: "#ffd166",
  },
  {
    id: "bell",
    name: "Deep Bell Buoy",
    short: "Bell Buoy",
    depth: "8.0 m",
    biteRate: 0.72,
    description: "Cold, dark water. Fewer bites, heavier legends.",
    accent: "#8ecbff",
  },
];

export const BAITS = [
  { id: "dough", name: "Honey Dough", short: "Dough", price: 4, pack: 5, attraction: 1.0 },
  { id: "shrimp", name: "River Shrimp", short: "Shrimp", price: 9, pack: 4, attraction: 1.22 },
  { id: "grub", name: "Glow Grub", short: "Glow", price: 16, pack: 3, attraction: 1.45 },
];

export const GEAR = {
  rod: [
    { name: "Bamboo Rod", power: 1.0, price: 0 },
    { name: "Cedar Rod", power: 1.18, price: 45 },
    { name: "Mooncarbon Rod", power: 1.42, price: 110 },
  ],
  line: [
    { name: "Cotton Line", strength: 1.0, price: 0 },
    { name: "Braided Line", strength: 1.28, price: 40 },
    { name: "Pearlthread Line", strength: 1.65, price: 105 },
  ],
  reel: [
    { name: "Wooden Reel", speed: 1.0, price: 0 },
    { name: "Brass Reel", speed: 1.25, price: 42 },
    { name: "Tideclock Reel", speed: 1.55, price: 115 },
  ],
};

export const SPECIES = [
  { id: "minnow", name: "Sun Minnow", rarity: "Common", minKg: 0.08, maxKg: 0.35, valuePerKg: 18, strength: 0.55, speed: 0.8, spots: { reed: 10, channel: 4, bell: 1 }, bait: "dough", phase: "dawn", color: "#ffd166", belly: "#fff3c4", pattern: "stripe" },
  { id: "perch", name: "Reed Perch", rarity: "Common", minKg: 0.25, maxKg: 0.9, valuePerKg: 24, strength: 0.8, speed: 0.9, spots: { reed: 9, channel: 5, bell: 1 }, bait: "shrimp", phase: "noon", color: "#58b368", belly: "#dff5c8", pattern: "bars" },
  { id: "dace", name: "Copper Dace", rarity: "Common", minKg: 0.2, maxKg: 0.75, valuePerKg: 27, strength: 0.75, speed: 1.15, spots: { reed: 6, channel: 8, bell: 2 }, bait: "dough", phase: "dusk", color: "#d9825f", belly: "#ffe0bd", pattern: "spots" },
  { id: "carp", name: "Moon Carp", rarity: "Uncommon", minKg: 0.8, maxKg: 2.6, valuePerKg: 34, strength: 1.15, speed: 0.75, spots: { reed: 4, channel: 7, bell: 3 }, bait: "dough", phase: "dusk", color: "#c9d6df", belly: "#f7fbff", pattern: "scales" },
  { id: "eel", name: "Lantern Eel", rarity: "Uncommon", minKg: 0.5, maxKg: 1.8, valuePerKg: 48, strength: 1.25, speed: 1.25, spots: { reed: 1, channel: 8, bell: 5 }, bait: "grub", phase: "dusk", color: "#315c7a", belly: "#ffe08a", pattern: "glow" },
  { id: "trout", name: "Bell Trout", rarity: "Uncommon", minKg: 0.7, maxKg: 2.4, valuePerKg: 52, strength: 1.35, speed: 1.2, spots: { reed: 1, channel: 5, bell: 8 }, bait: "shrimp", phase: "dawn", color: "#6fb7c9", belly: "#f2d7da", pattern: "spots" },
  { id: "catfish", name: "Velvet Catfish", rarity: "Rare", minKg: 1.6, maxKg: 4.8, valuePerKg: 58, strength: 1.7, speed: 0.65, spots: { reed: 2, channel: 6, bell: 6 }, bait: "shrimp", phase: "dusk", color: "#4b4e6d", belly: "#b8bdd6", pattern: "whiskers" },
  { id: "pike", name: "Glass Pike", rarity: "Rare", minKg: 1.2, maxKg: 3.9, valuePerKg: 74, strength: 1.65, speed: 1.45, spots: { reed: 2, channel: 6, bell: 7 }, bait: "grub", phase: "noon", color: "#9fd8cb", belly: "#effff9", pattern: "jaw" },
  { id: "koi", name: "Ember Koi", rarity: "Rare", minKg: 0.9, maxKg: 3.2, valuePerKg: 96, strength: 1.45, speed: 1.0, spots: { reed: 3, channel: 5, bell: 4 }, bait: "dough", phase: "dawn", color: "#ff7b54", belly: "#fff1d6", pattern: "patch" },
  { id: "salmon", name: "Pearl Salmon", rarity: "Epic", minKg: 2.2, maxKg: 6.5, valuePerKg: 112, strength: 2.05, speed: 1.35, spots: { reed: 0, channel: 4, bell: 8 }, bait: "shrimp", phase: "dawn", color: "#d9a7b0", belly: "#fff7f7", pattern: "pearl" },
  { id: "sturgeon", name: "Storm Sturgeon", rarity: "Epic", minKg: 3.5, maxKg: 9.5, valuePerKg: 128, strength: 2.45, speed: 0.8, spots: { reed: 0, channel: 2, bell: 9 }, bait: "grub", phase: "dusk", color: "#52616f", belly: "#cfd8dc", pattern: "armor" },
  { id: "king", name: "King of Reeds", rarity: "Legendary", minKg: 4.5, maxKg: 11.0, valuePerKg: 210, strength: 2.9, speed: 1.15, spots: { reed: 1, channel: 2, bell: 5 }, bait: "grub", phase: "dusk", color: "#f2c14e", belly: "#fff6d8", pattern: "crown" },
];

export const SHOP_ITEMS = [
  { id: "bait-dough", kind: "bait", baitId: "dough", name: "Honey Dough ×5", price: 4, note: "Reliable for bright shallow fish." },
  { id: "bait-shrimp", kind: "bait", baitId: "shrimp", name: "River Shrimp ×4", price: 9, note: "Perch, trout and salmon approve." },
  { id: "bait-grub", kind: "bait", baitId: "grub", name: "Glow Grub ×3", price: 16, note: "Calls eels, pike and deep legends." },
  { id: "gear-rod", kind: "gear", gearId: "rod", name: "Better Rod", price: 0, note: "Longer casts, stronger hook sets." },
  { id: "gear-line", kind: "gear", gearId: "line", name: "Stronger Line", price: 0, note: "Raises the safe tension ceiling." },
  { id: "gear-reel", kind: "gear", gearId: "reel", name: "Faster Reel", price: 0, note: "Wins distance before fish recover." },
];
