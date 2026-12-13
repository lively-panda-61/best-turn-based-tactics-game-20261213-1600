// Unit construction from map spawns and the initiative queue.
import { CLASSES } from './config.js';

let nextId = 1;

export function createUnit(spawn) {
  const cls = CLASSES[spawn.classId];
  return {
    id: nextId++,
    classId: spawn.classId,
    className: cls.name,
    silhouette: cls.silhouette,
    side: cls.side,
    name: spawn.name,
    x: spawn.x,
    y: spawn.y,
    hp: cls.hp,
    maxHp: cls.hp,
    move: cls.move,
    minRange: cls.minRange,
    maxRange: cls.maxRange,
    attack: cls.attack,
    defense: cls.defense,
    speed: cls.speed,
    heal: cls.heal || 0,
    ability: cls.ability,
    color: cls.color,
    accent: cls.accent,
    alive: true,
    cooldown: 0,
    shieldBonus: 0,
    slowed: 0,
    hasMoved: false,
    facing: cls.side === 'player' ? 1 : -1,
  };
}

export function createUnits(map) {
  nextId = 1;
  return [...map.playerSpawns, ...map.enemySpawns].map(createUnit);
}

export const livingUnits = (units, side) =>
  units.filter((u) => u.alive && (!side || u.side === side));

// Fastest first; ties alternate sides so neither army acts in one block.
export function initiativeOrder(units) {
  return livingUnits(units).sort((a, b) =>
    b.speed - a.speed || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
}

export function applyDamage(unit, amount) {
  unit.hp = Math.max(0, unit.hp - amount);
  if (unit.hp === 0) unit.alive = false;
  return unit.alive;
}

export function applyHeal(unit, amount) {
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  return healed;
}
