// Combat maths: a readable preview first, then one honest resolution.
import { tileAt, tilesBetween, manhattan } from './board.js';
import { TERRAIN } from './config.js';
import { applyDamage } from './units.js';

export function isFlanked(units, attacker, defender) {
  return units.some((u) =>
    u.alive && u !== attacker && u.side === attacker.side &&
    manhattan(u, defender) === 1);
}

export function previewAttack(board, units, attacker, defender, options = {}) {
  const reasons = [];
  let hitChance = 88;
  let damageBonus = 0;
  const defenderTile = tileAt(board, defender.x, defender.y);
  const attackerTile = tileAt(board, attacker.x, attacker.y);
  const cover = TERRAIN[defenderTile]?.cover || 0;
  if (cover > 0) {
    hitChance -= cover;
    reasons.push(`${TERRAIN[defenderTile].name} cover −${cover}% hit`);
  }
  if (manhattan(attacker, defender) > 1) {
    const blocked = tilesBetween(attacker, defender)
      .some((t) => ['F', 'R'].includes(tileAt(board, t.x, t.y)));
    if (blocked) {
      hitChance -= 15;
      reasons.push('shot threads through trees/ruins −15% hit');
    }
  }
  if (attackerTile === '^' && defenderTile !== '^') {
    hitChance += 10;
    damageBonus += 2;
    reasons.push('high ground +10% hit, +2 damage');
  }
  if (attackerTile === 'L') {
    damageBonus += 2;
    reasons.push('ember vent +2 damage');
  }
  if (isFlanked(units, attacker, defender)) {
    hitChance += 15;
    const flankDamage = attacker.classId === 'scout' ? 5 : 3;
    damageBonus += flankDamage;
    reasons.push(`flanked +15% hit, +${flankDamage} damage`);
  }
  if (defender.shieldBonus > 0) reasons.push(`shieldwall +${defender.shieldBonus} defense`);
  const base = Math.max(1, attacker.attack + damageBonus - defender.defense - (defender.shieldBonus || 0));
  const scale = options.scale ?? 1;
  hitChance = Math.max(25, Math.min(100, hitChance + (options.hitBonus || 0)));
  return {
    hitChance,
    minDamage: Math.max(1, Math.round((base - 1) * scale)),
    maxDamage: Math.max(1, Math.round((base + 1) * scale)),
    critChance: 10,
    kills: Math.round((base - 1) * scale) >= defender.hp,
    reasons,
  };
}

export function resolveAttack(board, units, attacker, defender, rng = Math.random, options = {}) {
  const preview = previewAttack(board, units, attacker, defender, options);
  const roll = rng() * 100;
  if (roll >= preview.hitChance) {
    const why = preview.reasons.length ? ` (${preview.reasons.join('; ')})` : '';
    return {
      hit: false, damage: 0, crit: false, preview,
      message: `${attacker.name} misses ${defender.name} — ${preview.hitChance}% to hit${why}.`,
    };
  }
  const spread = preview.maxDamage - preview.minDamage;
  let damage = preview.minDamage + Math.floor(rng() * (spread + 1));
  const crit = rng() * 100 < preview.critChance;
  if (crit) damage = Math.round(damage * 1.5);
  const survived = applyDamage(defender, damage);
  return {
    hit: true, damage, crit, preview, killed: !survived,
    message: `${attacker.name} hits ${defender.name} for ${damage}${crit ? ' — CRITICAL' : ''}${survived ? '' : ` — ${defender.name} falls!`}`,
  };
}

export function previewHeal(healer, target) {
  return { amount: Math.min(healer.heal || healer.ability?.amount || 9, target.maxHp - target.hp) };
}
