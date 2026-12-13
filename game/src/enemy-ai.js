// Enemy planning: score every reachable square against every legal target.
import { reachableTiles, canAttackFrom, terrainAt, manhattan } from './board.js';
import { previewAttack } from './combat.js';
import { livingUnits } from './units.js';

export function chooseEnemyAction(board, units, unit) {
  const foes = livingUnits(units, unit.side === 'enemy' ? 'player' : 'enemy');
  const allies = livingUnits(units, unit.side);
  const squares = [{ x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] },
    ...reachableTiles(board, units, unit).values()];
  let best = null;

  for (const square of squares) {
    const ghost = { ...unit, x: square.x, y: square.y };
    const cover = terrainAt(board, square.x, square.y).cover;
    const nearestFoe = Math.min(...foes.map((f) => manhattan(square, f)));
    const danger = foes.filter((f) => manhattan(square, f) === 1).length;
    const score = cover * 0.35 - nearestFoe * 4 - danger * 6 - square.cost * 0.2;

    for (const foe of foes) {
      if (!canAttackFrom(unit, square, foe)) continue;
      const preview = previewAttack(board, units, ghost, foe);
      const expected = (preview.minDamage + preview.maxDamage) / 2 * preview.hitChance / 100;
      const killBonus = preview.maxDamage >= foe.hp ? 45 : 0;
      const focusBonus = (1 - foe.hp / foe.maxHp) * 14;
      const total = score + expected * 6 + killBonus + focusBonus;
      if (!best || total > best.score) {
        best = { moveTo: { x: square.x, y: square.y }, path: square.path, targetId: foe.id, healTargetId: null, score: total };
      }
    }

    if (unit.heal > 0) {
      for (const ally of allies) {
        if (ally === unit || ally.hp >= ally.maxHp) continue;
        if (manhattan(square, ally) > 3) continue;
        const healed = Math.min(unit.heal, ally.maxHp - ally.hp);
        const total = score + healed * 7 + (ally.hp <= ally.maxHp / 3 ? 25 : 0);
        if (!best || total > best.score) {
          best = { moveTo: { x: square.x, y: square.y }, path: square.path, targetId: null, healTargetId: ally.id, score: total };
        }
      }
    }

    if (!best || score > best.score) {
      best = { moveTo: { x: square.x, y: square.y }, path: square.path, targetId: null, healTargetId: null, score };
    }
  }
  return best;
}
