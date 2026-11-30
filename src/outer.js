// The worlds of the other domes (in the same order as the domes in overworld.js buildUniverse).
// Each dome has a theme: its palette, its sea and sky, the landmark it builds everywhere, and
// five named worlds. They are future chapters: you can visit and go inside, nothing to play yet.
export const OUTER = [
  {
    key: 'crimson', dome: 'The Crimson Reach', landmark: 'forge',
    pal: [0x5a0a04, 0x3a1a14, 0x5c2a1c, 0x3a1410, 0xff7a3a, 0.36],
    sea: 0.5, deep: 0x3a0602, shallow: 0xff5a1a, sky: 0x1a0606, lava: true,
    regions: ['Ember Peaks', 'Molten Bay', 'The Black Forges', 'Smoke Plains'],
    worlds: [
      ['Forge of Embers', 'War-forges that never cool'],
      ['Scale Citadel', 'Seat of the Draco governors'],
      ['Ash Fields', 'Old battles still smoulder here'],
      ['Warfleet Yards', 'Where the invasion fleets are built'],
      ['Burning Gate', 'The rift opens above it'],
    ],
  },
  {
    key: 'violet', dome: 'The Violet Deep', landmark: 'temple',
    pal: [0x2a1a6a, 0x7a6ac0, 0x5a4a9a, 0x3a2a6a, 0xd9c8ff, 0.5],
    sea: 0.45, deep: 0x140a3a, shallow: 0x6a4ad0, sky: 0x0c0820,
    regions: ['The Drowned Steps', 'Dream Reef', 'Crystal Abyss', 'Moonlit Shoals'],
    worlds: [
      ['Drowned Temple', 'Its bells still ring under the waves'],
      ["Dreamers' Reef", 'Giants sleep here, dreaming'],
      ['Crystal Abyss', 'Living crystal grows from the deep'],
      ['Pearl Hollow', 'A cave of light under the sea'],
      ['The Sleeping Isle', 'Nobody who lands there wakes'],
    ],
  },
  {
    key: 'gold', dome: 'The Golden Hive', landmark: 'towers',
    pal: [0x8a6a2a, 0xf0dca0, 0xe0c060, 0xc09a40, 0xfff2c0, 0.36],
    sea: 0.55, deep: 0x4a3410, shallow: 0xe0b060, sky: 0x1a1208,
    regions: ['The Thousand Towers', 'Light Engine', 'The Great Archive', 'Hive Gardens'],
    worlds: [
      ['Thousand Towers', 'A city taller than the clouds'],
      ['Light Engine', 'It powers the whole dome'],
      ['The Great Archive', 'Every world, written down'],
      ['Hive Gardens', 'Golden fields tended by machines'],
      ['Sky Docks', 'Ships of light come and go'],
    ],
  },
  {
    key: 'green', dome: 'The Verdant Halo', landmark: 'trees',
    pal: [0x1a5a4a, 0xc8d890, 0x3f9a3a, 0x2a6a2a, 0xa0e070, 0.4],
    sea: 0.55, deep: 0x0a3a32, shallow: 0x3ab08a, sky: 0x08180f,
    regions: ['Elder Grove', 'Seed-Ship Harbour', 'The Canopy', 'Root Sea'],
    worlds: [
      ['Elder Grove', 'Trees older than the domes'],
      ['Seed-Ship Harbour', 'Ships that carry whole forests'],
      ['Canopy Realm', 'A city in the treetops'],
      ['Root Sea', 'Roots as wide as rivers'],
      ['Bloom Isle', 'It flowers once a century'],
    ],
  },
  {
    key: 'azure', dome: 'The Azure Expanse', landmark: 'arks',
    pal: [0x1a6ac4, 0xe0e8f0, 0x5ab0c8, 0x3a8aa8, 0xffffff, 0.6],
    sea: 0.3, deep: 0x06305a, shallow: 0x3ac8e0, sky: 0x061a2e,
    regions: ['Ark Harbour', "Wardens' Lighthouse", 'Coral Throne', 'Tide Isles'],
    worlds: [
      ['Ark Harbour', 'Floating arks the size of towns'],
      ["Wardens' Lighthouse", 'Its light guides ships between domes'],
      ['Coral Throne', 'The Wardens of water meet here'],
      ['Tide Isles', 'Islands that drift with the tide'],
      ['The Endless Sea', 'No one has found its far shore'],
    ],
  },
];

// Who rules each dome, and a secret you only learn by landing there. All fictional.
const RULE = {
  crimson: {
    ruler: { name: 'The Ember Throne', color: '#ff7a4a', stance: 'enemy', note: 'Draco war-governors rule from the Scale Citadel. Every invasion fleet is built here.' },
    secret: 'The rift is anchored under the Burning Gate. Break the anchor and the invasion road closes.',
  },
  violet: {
    ruler: { name: 'The Dreaming Choir', color: '#c9a8ff', stance: 'neutral', note: 'Priests who sing to the sleeping giants so that they never wake.' },
    secret: 'The giants of the Reef are dreaming this whole dome. If they wake, it ends.',
  },
  gold: {
    ruler: { name: 'The Hive Mind of Aurel', color: '#ffd27a', stance: 'neutral', note: 'A city that thinks with a million golden drones. It trades light for knowledge.' },
    secret: 'The Great Archive holds a map of every dome, even ones nobody has ever seen.',
  },
  green: {
    ruler: { name: 'The Elder Grove', color: '#8fd07a', stance: 'ally', note: 'Tree-folk as old as the domes. They welcome anyone who plants a seed.' },
    secret: 'One seed-ship never came back. Its forest is still growing somewhere in the void.',
  },
  azure: {
    ruler: { name: 'Wardens of the Tide', color: '#8ff0ff', stance: 'ally', note: 'Keepers of the water and of the Lighthouse that guides ships between domes.' },
    secret: 'The Lighthouse beam can be turned. Whoever turns it chooses where the ships go.',
  },
};
// One signal hidden on each world, in the same order as its worlds: what it is, and what it tells you.
const SIGNALS = {
  crimson: [
    ['A cold forge-heart', 'Inside the cooled metal, a carving of a sun with a dark centre. Even the Draco remember Sol.'],
    ['A sealed throne-room log', 'The governors argue: half of them fear Earth is waking up. The other half want to strike first.'],
    ['A buried Earth probe', 'An old probe from Earth, half melted. Someone here kept it safe for a very long time.'],
    ['A wrecked scout ship', 'Its course was set for Nibiru’s rift, then changed at the last second. Someone on board changed sides.'],
    ['The rift anchor’s echo', 'A low hum under the gate: the same beat as Sol’s heart. The rift is drinking from it.'],
  ],
  violet: [
    ['A drowned bell', 'Ring it and every giant on the Reef turns over in its sleep.'],
    ['A dream-stone', 'Hold it and you see Earth from the sky, the way the giants dream it.'],
    ['A living crystal seed', 'Wherever you carry it, it grows a little towards the light of Sol.'],
    ['A pearl that glows', 'Inside is a tiny map of all six domes, and of a light above them that no one has named.'],
    ['A sleeper’s message', 'Scratched into the rock: “We chose to dream so that you could stay awake.”'],
  ],
  gold: [
    ['A fallen light-drone', 'Its last recording shows a tower that reaches past the top of the dome.'],
    ['A spare engine core', 'It runs on the same light that flows out of the Heart of Sol.'],
    ['An archive fragment', 'One page of the Great Archive: a list of worlds, and yours is underlined.'],
    ['A golden seed vault', 'Seeds from a hundred worlds, labelled in a script that looks like Lyran.'],
    ['A docking beacon', 'It still calls ships home, in a voice that sounds almost like a song.'],
  ],
  green: [
    ['An elder carving', 'The oldest tree bears a carving of the first dome being built.'],
    ['A lost seed-ship’s log', 'It left to plant a forest in the void. Its last entry: “We have found the light at the edge.”'],
    ['A canopy lantern', 'It only lights up when someone kind is holding it.'],
    ['A root shrine', 'All the roots of the Halo meet here, beating slowly, like a second heart.'],
    ['A century flower', 'It opened for you. The Gardeners say that has never happened before.'],
  ],
  azure: [
    ['A sunken ark', 'Full of animals carved in wood, two of every kind, from a world that drowned.'],
    ['A lighthouse lens', 'Look through it and you can see a light far above everything, beyond the domes.'],
    ['A coral archive', 'The Wardens record every storm in coral. The oldest marks the night the domes were made.'],
    ['A drifting buoy', 'It repeats one message, over and over: “The water remembers who you are.”'],
    ['A glass orb', 'A message from someone who set out across the Endless Sea: “There is a shore. Keep going.”'],
  ],
};
for (const T of OUTER) Object.assign(T, RULE[T.key], { signals: SIGNALS[T.key] });

// 'outer:<dome>:<world>' ids, used to go inside one of these worlds
export function outerInfo(id) {
  const [, di, wi] = id.split(':').map(Number);
  const T = OUTER[di];
  if (!T) return null;
  const [name, teaser] = T.worlds[wi] || T.worlds[0];
  return { T, di, wi, name, teaser };
}
