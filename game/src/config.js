// Static game data: terrain, unit classes and the three campaign maps.
export const BOARD_WIDTH = 12;
export const BOARD_HEIGHT = 9;

export const TERRAIN = {
  '.': { name: 'Meadow', moveCost: 1, cover: 0, blurb: 'Open ground. No cover.' },
  F: { name: 'Pine forest', moveCost: 2, cover: 20, blurb: 'Costs 2 to enter. -20% to be hit.' },
  R: { name: 'Ruins', moveCost: 2, cover: 25, blurb: 'Costs 2 to enter. -25% to be hit.' },
  '^': { name: 'High ground', moveCost: 2, cover: 10, blurb: 'Costs 2. +10% hit and +2 damage from above.' },
  '~': { name: 'River', moveCost: Infinity, cover: 0, blurb: 'Impassable. Cross at a bridge.' },
  B: { name: 'Bridge', moveCost: 1, cover: 0, blurb: 'A narrow crossing. No cover — do not linger.' },
  S: { name: 'Shrine', moveCost: 1, cover: 10, blurb: 'Restores 4 HP at the start of your turn.' },
  L: { name: 'Ember vent', moveCost: 2, cover: 0, blurb: 'Costs 2. Attacks from a vent deal +2 damage.' },
};

export const CLASSES = {
  knight: {
    side: 'player', name: 'Knight', silhouette: 'tower-shield', color: '#3e7cb1', accent: '#d9e6f2',
    hp: 34, move: 4, minRange: 1, maxRange: 1, attack: 9, defense: 3, speed: 5,
    ability: { id: 'shieldwall', name: 'Shieldwall', cooldown: 3, target: 'self',
      blurb: 'You and adjacent allies gain +3 defense until your next turn.' },
  },
  archer: {
    side: 'player', name: 'Archer', silhouette: 'longbow', color: '#4c956c', accent: '#f2e8cf',
    hp: 22, move: 4, minRange: 2, maxRange: 3, attack: 8, defense: 1, speed: 7,
    ability: { id: 'volley', name: 'Arrow Volley', cooldown: 3, target: 'enemy',
      blurb: 'Rain arrows on a tile: every enemy beside it takes 70% damage.' },
  },
  mage: {
    side: 'player', name: 'Ember Mage', silhouette: 'tall-staff', color: '#9b5de5', accent: '#ffd166',
    hp: 20, move: 4, minRange: 1, maxRange: 2, attack: 10, defense: 0, speed: 6,
    ability: { id: 'nova', name: 'Ember Nova', cooldown: 3, target: 'self',
      blurb: 'Blast every adjacent enemy for 7 damage. No miss.' },
  },
  cleric: {
    side: 'player', name: 'Cleric', silhouette: 'sun-mace', color: '#e9c46a', accent: '#fff7e0',
    hp: 24, move: 4, minRange: 1, maxRange: 2, attack: 5, defense: 1, speed: 6, heal: 9,
    ability: { id: 'mend', name: 'Mend', cooldown: 2, target: 'ally', range: 3,
      blurb: 'Restore 9 HP to an ally within 3 tiles.' },
  },
  scout: {
    side: 'player', name: 'Scout', silhouette: ' twin-daggers'.trim(), color: '#2a9d8f', accent: '#caf0f8',
    hp: 24, move: 6, minRange: 1, maxRange: 1, attack: 7, defense: 1, speed: 9,
    ability: { id: 'hamstring', name: 'Hamstring', cooldown: 2, target: 'enemy',
      blurb: 'Strike an adjacent enemy and cut its movement by 2 for a round.' },
  },
  brute: {
    side: 'enemy', name: 'Ash Brute', silhouette: 'great-axe', color: '#b23a48', accent: '#f4d8d8',
    hp: 36, move: 4, minRange: 1, maxRange: 1, attack: 10, defense: 2, speed: 4,
    ability: { id: 'cleave', name: 'Cleave', cooldown: 3, target: 'enemy', blurb: 'A heavy swing.' },
  },
  skirmisher: {
    side: 'enemy', name: 'Skirmisher', silhouette: 'spear-runner', color: '#c75146', accent: '#ffe5d9',
    hp: 22, move: 6, minRange: 1, maxRange: 1, attack: 7, defense: 1, speed: 8,
    ability: { id: 'dart', name: 'Dart', cooldown: 2, target: 'enemy', blurb: 'Quick and cruel.' },
  },
  hexer: {
    side: 'enemy', name: 'Hexer', silhouette: 'horned-hood', color: '#6d3b8a', accent: '#e0c3fc',
    hp: 20, move: 4, minRange: 2, maxRange: 3, attack: 9, defense: 0, speed: 6,
    ability: { id: 'hex', name: 'Hex', cooldown: 3, target: 'enemy', blurb: 'A curse from afar.' },
  },
  spearman: {
    side: 'enemy', name: 'Spearman', silhouette: 'long-spear', color: '#a44a3f', accent: '#f2cc8f',
    hp: 28, move: 4, minRange: 1, maxRange: 2, attack: 8, defense: 2, speed: 5,
    ability: { id: 'brace', name: 'Brace', cooldown: 3, target: 'self', blurb: 'Spears levelled.' },
  },
  acolyte: {
    side: 'enemy', name: 'Ash Acolyte', silhouette: 'censer', color: '#8a5a44', accent: '#ffd6ba',
    hp: 22, move: 4, minRange: 1, maxRange: 2, attack: 5, defense: 1, speed: 6, heal: 8,
    ability: { id: 'ashmend', name: 'Ash Mend', cooldown: 2, target: 'ally', range: 3, blurb: 'Mends an ally.' },
  },
  warden: {
    side: 'enemy', name: 'The Ember Warden', silhouette: 'crowned-maul', color: '#7f1d1d', accent: '#ffb703',
    hp: 50, move: 4, minRange: 1, maxRange: 1, attack: 12, defense: 3, speed: 5,
    ability: { id: 'quake', name: 'Quake', cooldown: 3, target: 'self', blurb: 'The ground answers.' },
  },
};

export const MAPS = [
  {
    id: 'ford', title: 'I · The Sunken Ford',
    objective: 'Rout the ash raiders. Cross the bridge — or shoot across the river.',
    rows: [
      '..FF...~.FF.',
      '.F.....~..F.',
      '....F..~RR..',
      '..R...F~....',
      '.......B..R.',
      '.F..F..~.F..',
      '....RR.~....',
      '..F....~.FF.',
      '.FF....~...F',
    ],
    playerSpawns: [
      { classId: 'knight', name: 'Bram', x: 3, y: 4 },
      { classId: 'archer', name: 'Wren', x: 2, y: 3 },
      { classId: 'mage', name: 'Sable', x: 2, y: 5 },
      { classId: 'cleric', name: 'Odile', x: 1, y: 4 },
      { classId: 'scout', name: 'Pip', x: 4, y: 6 },
    ],
    enemySpawns: [
      { classId: 'brute', name: 'Ghor', x: 9, y: 4 },
      { classId: 'skirmisher', name: 'Vex', x: 8, y: 2 },
      { classId: 'hexer', name: 'Mother Ash', x: 10, y: 3 },
      { classId: 'spearman', name: 'Dain', x: 8, y: 5 },
      { classId: 'skirmisher', name: 'Rook', x: 9, y: 7 },
      { classId: 'acolyte', name: 'Sister Cinder', x: 10, y: 6 },
    ],
  },
  {
    id: 'shrine', title: 'II · The Drowned Shrine',
    objective: 'Take the shrine island. It mends whoever holds it — do not let them keep it.',
    rows: [
      '..FF....FF..',
      '.F..~~~~..F.',
      '....~SS~....',
      '.R..~~~~..R.',
      '.....BB.....',
      '..F......F..',
      '.F..RRRR..F.',
      '....F..F....',
      '..FF....FF..',
    ],
    playerSpawns: [
      { classId: 'knight', name: 'Bram', x: 5, y: 7 },
      { classId: 'archer', name: 'Wren', x: 3, y: 6 },
      { classId: 'mage', name: 'Sable', x: 7, y: 6 },
      { classId: 'cleric', name: 'Odile', x: 6, y: 8 },
      { classId: 'scout', name: 'Pip', x: 4, y: 5 },
    ],
    enemySpawns: [
      { classId: 'spearman', name: 'Dain', x: 5, y: 2 },
      { classId: 'hexer', name: 'Mother Ash', x: 6, y: 2 },
      { classId: 'brute', name: 'Ghor', x: 6, y: 5 },
      { classId: 'skirmisher', name: 'Vex', x: 2, y: 4 },
      { classId: 'skirmisher', name: 'Rook', x: 9, y: 4 },
      { classId: 'acolyte', name: 'Sister Cinder', x: 8, y: 1 },
    ],
  },
  {
    id: 'warden', title: 'III · The Ember Warden',
    objective: 'Break the Warden on the high ground. Ember vents feed every blow struck from them.',
    rows: [
      '..^^....^^..',
      '.^..RR....^.',
      '...^....FF..',
      '..R..^^..R..',
      '....F....F..',
      '.FF..^^..FF.',
      '...R....R...',
      '..^^.LL.^^..',
      '.^....LL...^',
    ],
    playerSpawns: [
      { classId: 'knight', name: 'Bram', x: 2, y: 7 },
      { classId: 'archer', name: 'Wren', x: 1, y: 6 },
      { classId: 'mage', name: 'Sable', x: 3, y: 8 },
      { classId: 'cleric', name: 'Odile', x: 1, y: 8 },
      { classId: 'scout', name: 'Pip', x: 4, y: 6 },
    ],
    enemySpawns: [
      { classId: 'warden', name: 'The Ember Warden', x: 8, y: 3 },
      { classId: 'brute', name: 'Ghor', x: 7, y: 5 },
      { classId: 'hexer', name: 'Mother Ash', x: 10, y: 2 },
      { classId: 'spearman', name: 'Dain', x: 7, y: 2 },
      { classId: 'skirmisher', name: 'Vex', x: 9, y: 6 },
      { classId: 'acolyte', name: 'Sister Cinder', x: 10, y: 5 },
    ],
  },
];
