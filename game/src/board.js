// Grid geometry: terrain lookup, movement flood-fill and attack rings.
import { BOARD_WIDTH, BOARD_HEIGHT, TERRAIN } from './config.js';

export const keyOf = (x, y) => `${x},${y}`;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < BOARD_WIDTH && y < BOARD_HEIGHT;

export function createBoard(map) {
  return { map, rows: map.rows, width: BOARD_WIDTH, height: BOARD_HEIGHT };
}

export function tileAt(board, x, y) {
  return inBounds(x, y) ? board.rows[y][x] : null;
}

export function terrainAt(board, x, y) {
  return TERRAIN[tileAt(board, x, y)] || TERRAIN['.'];
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs. Returns Map key -> {x, y, cost, path:[{x,y}...]}.
export function reachableTiles(board, units, unit) {
  const budget = Math.max(0, unit.move - (unit.slowed || 0));
  const occupied = new Set(
    units.filter((u) => u.alive && u !== unit).map((u) => keyOf(u.x, u.y)),
  );
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  best.set(keyOf(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const node = queue.shift();
    if (node.cost > best.get(keyOf(node.x, node.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = node.x + dx;
      const y = node.y + dy;
      if (!inBounds(x, y) || occupied.has(keyOf(x, y))) continue;
      const step = terrainAt(board, x, y).moveCost;
      if (!Number.isFinite(step)) continue;
      const cost = node.cost + step;
      if (cost > budget) continue;
      const known = best.get(keyOf(x, y));
      if (!known || cost < known.cost) {
        const entry = { x, y, cost, path: [...node.path, { x, y }] };
        best.set(keyOf(x, y), entry);
        queue.push(entry);
      }
    }
  }
  best.delete(keyOf(unit.x, unit.y));
  return best;
}

// Tiles a unit could strike from a given square (a ring for ranged classes).
export function attackTiles(board, unit, fromX, fromY) {
  const tiles = [];
  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d >= unit.minRange && d <= unit.maxRange) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function canAttackFrom(unit, from, target) {
  const d = manhattan(from, target);
  return d >= unit.minRange && d <= unit.maxRange;
}

// Squares strictly between two tiles, for cover checks on ranged shots.
export function tilesBetween(a, b) {
  const tiles = [];
  let x = a.x;
  let y = a.y;
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1;
  const sy = a.y < b.y ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 64; guard += 1) {
    if (x === b.x && y === b.y) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (!(x === b.x && y === b.y)) tiles.push({ x, y });
  }
  return tiles;
}
