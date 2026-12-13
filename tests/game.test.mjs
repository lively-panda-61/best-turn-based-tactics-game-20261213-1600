import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, CLASSES, TERRAIN } from '../game/src/config.js';
import { createBoard, reachableTiles, attackTiles, tileAt, manhattan } from '../game/src/board.js';
import { createUnits, initiativeOrder, livingUnits } from '../game/src/units.js';
import { previewAttack, resolveAttack, previewHeal } from '../game/src/combat.js';
import { chooseEnemyAction } from '../game/src/enemy-ai.js';

test('three maps are well formed with distinct terrain plans', () => {
  assert.equal(MAPS.length, 3);
  for (const map of MAPS) {
    assert.equal(map.rows.length, 9);
    assert.ok(map.rows.every((row) => row.length === 12));
    assert.ok(map.playerSpawns.length >= 5);
    assert.ok(map.enemySpawns.length >= 5);
  }
  assert.ok(MAPS[0].rows.join('').includes('F'));
  assert.ok(MAPS[1].rows.join('').includes('~'));
  assert.ok(MAPS[2].rows.join('').includes('^'));
});

test('five player classes have distinct silhouettes and abilities', () => {
  const heroes = Object.values(CLASSES).filter((c) => c.side === 'player');
  assert.equal(heroes.length, 5);
  assert.equal(new Set(heroes.map((c) => c.silhouette)).size, 5);
  assert.equal(new Set(heroes.map((c) => c.ability.name)).size, 5);
});

test('movement respects terrain cost, water and occupied tiles', () => {
  const board = createBoard(MAPS[0]);
  const units = createUnits(MAPS[0]);
  const scout = units.find((u) => u.classId === 'scout');
  const reach = reachableTiles(board, units, scout);
  assert.ok(reach.size > 8);
  for (const key of reach.keys()) {
    const [x, y] = key.split(',').map(Number);
    assert.notEqual(tileAt(board, x, y), '~');
    assert.ok(!units.some((u) => u.alive && u !== scout && u.x === x && u.y === y));
  }
  assert.equal(TERRAIN.F.moveCost, 2);
  assert.equal(TERRAIN['~'].moveCost, Infinity);
});

test('attack range uses a ring for ranged classes', () => {
  const board = createBoard(MAPS[0]);
  const units = createUnits(MAPS[0]);
  const archer = units.find((u) => u.classId === 'archer');
  const tiles = attackTiles(board, archer, archer.x, archer.y);
  assert.ok(tiles.every((t) => manhattan(t, archer) >= 2 && manhattan(t, archer) <= 3));
  assert.ok(tiles.length > 12);
});

test('initiative interleaves sides by speed and skips the dead', () => {
  const units = createUnits(MAPS[0]);
  units[0].alive = false;
  const order = initiativeOrder(units);
  assert.ok(!order.includes(units[0]));
  assert.ok(order[0].speed >= order[order.length - 1].speed);
  assert.equal(livingUnits(units, 'player').length, 4);
});

test('forest cover lowers hit chance and preview explains why', () => {
  const board = createBoard(MAPS[0]);
  const units = createUnits(MAPS[0]);
  const archer = units.find((u) => u.classId === 'archer');
  const brute = units.find((u) => u.side === 'enemy');
  brute.x = 6; brute.y = 3; // forest tile on map 1
  assert.equal(tileAt(board, 6, 3), 'F');
  const covered = previewAttack(board, units, archer, brute);
  brute.x = 6; brute.y = 4;
  const open = previewAttack(board, units, archer, brute);
  assert.ok(covered.hitChance < open.hitChance);
  assert.ok(covered.reasons.some((r) => /forest cover/i.test(r)));
  assert.ok(covered.minDamage <= covered.maxDamage);
});

test('flanking and high ground raise damage in the preview', () => {
  const board = createBoard(MAPS[2]);
  const units = createUnits(MAPS[2]);
  const knight = units.find((u) => u.classId === 'knight');
  const scout = units.find((u) => u.classId === 'scout');
  const brute = units.find((u) => u.side === 'enemy');
  knight.x = 5; knight.y = 4; brute.x = 6; brute.y = 4; scout.x = 7; scout.y = 4;
  const flanked = previewAttack(board, units, knight, brute);
  scout.x = 0; scout.y = 8;
  const plain = previewAttack(board, units, knight, brute);
  assert.ok(flanked.maxDamage > plain.maxDamage);
  assert.ok(flanked.reasons.some((r) => /flank/i.test(r)));
});

test('resolveAttack is deterministic under a seeded rng and reports misses', () => {
  const board = createBoard(MAPS[0]);
  const units = createUnits(MAPS[0]);
  const knight = units.find((u) => u.classId === 'knight');
  const brute = units.find((u) => u.side === 'enemy');
  knight.x = 5; knight.y = 4; brute.x = 6; brute.y = 4;
  const miss = resolveAttack(board, units, knight, brute, () => 0.999);
  assert.equal(miss.hit, false);
  assert.match(miss.message, /miss/i);
  const hpBefore = brute.hp;
  const hit = resolveAttack(board, units, knight, brute, () => 0.01);
  assert.equal(hit.hit, true);
  assert.ok(brute.hp < hpBefore);
});

test('heal preview caps at missing health', () => {
  const units = createUnits(MAPS[0]);
  const cleric = units.find((u) => u.classId === 'cleric');
  const knight = units.find((u) => u.classId === 'knight');
  knight.hp = knight.maxHp - 3;
  assert.equal(previewHeal(cleric, knight).amount, 3);
});

test('enemy AI moves toward a target and attacks when in range', () => {
  const board = createBoard(MAPS[0]);
  const units = createUnits(MAPS[0]);
  const brute = units.find((u) => u.classId === 'brute');
  const plan = chooseEnemyAction(board, units, brute);
  assert.ok(plan.moveTo);
  assert.ok(plan.score > -Infinity);
  const knight = units.find((u) => u.classId === 'knight');
  knight.x = brute.x - 1; knight.y = brute.y;
  const attackPlan = chooseEnemyAction(board, units, brute);
  assert.equal(attackPlan.targetId, knight.id);
});
