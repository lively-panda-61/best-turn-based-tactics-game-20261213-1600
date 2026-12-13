// Canvas rendering: terrain, overlays, unit figures and battle effects.
import { tileAt, keyOf } from './board.js';

export const TILE = 64;

function hash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967295;
}

function drawTerrainTile(ctx, char, x, y, time) {
  const px = x * TILE;
  const py = y * TILE;
  const checker = (x + y) % 2 === 0;
  ctx.fillStyle = checker ? '#64854f' : '#5b7c48';
  ctx.fillRect(px, py, TILE, TILE);

  if (char === '~' || char === 'B') {
    const grad = ctx.createLinearGradient(px, py, px, py + TILE);
    grad.addColorStop(0, '#2e6f8e');
    grad.addColorStop(1, '#1f5570');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(190,230,245,.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const wy = py + 14 + i * 18 + Math.sin(time / 700 + x + i) * 2;
      const off = (hash(x, y, i) * 18 + (time / 60 + i * 9) % 18) - 9;
      ctx.beginPath();
      ctx.moveTo(px + 8 + off, wy);
      ctx.quadraticCurveTo(px + 24 + off, wy - 5, px + 40 + off, wy);
      ctx.stroke();
    }
    if (char === 'B') {
      ctx.fillStyle = '#8a6844';
      ctx.fillRect(px, py + 10, TILE, TILE - 20);
      ctx.strokeStyle = '#6d5133';
      ctx.lineWidth = 2;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(px + i * 16, py + 10);
        ctx.lineTo(px + i * 16, py + TILE - 10);
        ctx.stroke();
      }
      ctx.fillStyle = '#a37c50';
      ctx.fillRect(px, py + 8, TILE, 5);
      ctx.fillRect(px, py + TILE - 13, TILE, 5);
    }
    return;
  }

  // Grass detail on land tiles.
  ctx.strokeStyle = 'rgba(46,74,38,.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i += 1) {
    const gx = px + 7 + hash(x, y, i) * 50;
    const gy = py + 12 + hash(y, x, i + 9) * 44;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 2.5, gy - 6);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 5, gy - 6);
    ctx.stroke();
  }

  if (char === 'F') {
    ctx.fillStyle = 'rgba(28,54,34,.55)';
    ctx.fillRect(px, py, TILE, TILE);
    const trees = [[20, 42, 1], [43, 36, 0.85], [32, 54, 0.7]];
    for (const [tx, ty, s] of trees) {
      ctx.fillStyle = '#5b4128';
      ctx.fillRect(px + tx - 2.5, py + ty - 6, 5, 9);
      for (let layer = 0; layer < 3; layer += 1) {
        const w = (26 - layer * 6) * s;
        const top = py + ty - 12 - layer * 11 * s;
        ctx.fillStyle = ['#24482c', '#2c5a36', '#377040'][layer];
        ctx.beginPath();
        ctx.moveTo(px + tx - w / 2, top + 14 * s);
        ctx.lineTo(px + tx, top - 8 * s);
        ctx.lineTo(px + tx + w / 2, top + 14 * s);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (char === 'R') {
    ctx.fillStyle = 'rgba(120,116,104,.35)';
    ctx.fillRect(px, py, TILE, TILE);
    const blocks = [[8, 38, 20, 16], [30, 30, 24, 22], [16, 16, 15, 14], [42, 12, 13, 18]];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillStyle = '#8d897c';
      ctx.fillRect(px + bx, py + by, bw, bh);
      ctx.fillStyle = '#a5a191';
      ctx.fillRect(px + bx, py + by, bw, 4);
      ctx.strokeStyle = 'rgba(60,58,50,.7)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(px + bx, py + by, bw, bh);
      ctx.beginPath();
      ctx.moveTo(px + bx + bw * 0.4, py + by + 3);
      ctx.lineTo(px + bx + bw * 0.55, py + by + bh - 3);
      ctx.stroke();
    }
  } else if (char === '^') {
    ctx.fillStyle = checker ? '#7d8a52' : '#74804b';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#9a8a5c';
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 56);
    ctx.lineTo(px + 32, py + 14);
    ctx.lineTo(px + 60, py + 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b3a06e';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 14);
    ctx.lineTo(px + 60, py + 56);
    ctx.lineTo(px + 32, py + 56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,76,44,.65)';
    ctx.lineWidth = 1.6;
    for (const t of [0.35, 0.62]) {
      ctx.beginPath();
      ctx.moveTo(px + 32 - 28 * t, py + 14 + 42 * t);
      ctx.lineTo(px + 32 + 28 * t, py + 14 + 42 * t);
      ctx.stroke();
    }
  } else if (char === 'S') {
    ctx.fillStyle = 'rgba(214,203,164,.4)';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = '#d9c98f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px + 32, py + 34, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,201,143,.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px + 32, py + 34, 15, 0, Math.PI * 2);
    ctx.stroke();
    const glow = 0.75 + Math.sin(time / 500 + x) * 0.25;
    ctx.fillStyle = `rgba(255, 225, 150, ${glow})`;
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 12);
    ctx.lineTo(px + 39, py + 30);
    ctx.lineTo(px + 32, py + 44);
    ctx.lineTo(px + 25, py + 30);
    ctx.closePath();
    ctx.fill();
  } else if (char === 'L') {
    ctx.fillStyle = '#3d3230';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#4c3e3a';
    ctx.beginPath();
    ctx.arc(px + 32, py + 36, 20, 0, Math.PI * 2);
    ctx.fill();
    const glow = 0.7 + Math.sin(time / 380 + x * 2 + y) * 0.3;
    ctx.strokeStyle = `rgba(255, 122, 26, ${glow})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 14, py + 48);
    ctx.lineTo(px + 28, py + 34);
    ctx.lineTo(px + 38, py + 42);
    ctx.lineTo(px + 50, py + 26);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 170, 60, ${glow})`;
    ctx.beginPath();
    ctx.arc(px + 32, py + 36, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOverlays(ctx, state, time) {
  if (state.phase !== 'player') return;
  const active = state.units.find((u) => u.id === state.activeId);
  if (!active || active.side !== 'player') return;

  if (!active.hasMoved && state.mode === 'move') {
    for (const tile of state.reachable.values()) {
      ctx.fillStyle = 'rgba(87,199,227,.34)';
      ctx.fillRect(tile.x * TILE + 2, tile.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = 'rgba(220,246,255,.9)';
      ctx.beginPath();
      ctx.arc(tile.x * TILE + 32, tile.y * TILE + 32, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Attack ring: red corner brackets, never a wash over the board.
  const ring = state.mode === 'ability' ? state.abilityTiles : state.attackRing;
  if (ring) {
    ctx.strokeStyle = state.mode === 'ability' ? '#c39bff' : 'rgba(239,111,108,.95)';
    ctx.lineWidth = 3;
    for (const t of ring) {
      const px = t.x * TILE;
      const py = t.y * TILE;
      const L = 13;
      ctx.beginPath();
      ctx.moveTo(px + 3, py + 3 + L); ctx.lineTo(px + 3, py + 3); ctx.lineTo(px + 3 + L, py + 3);
      ctx.moveTo(px + TILE - 3 - L, py + 3); ctx.lineTo(px + TILE - 3, py + 3); ctx.lineTo(px + TILE - 3, py + 3 + L);
      ctx.moveTo(px + TILE - 3, py + TILE - 3 - L); ctx.lineTo(px + TILE - 3, py + TILE - 3); ctx.lineTo(px + TILE - 3 - L, py + TILE - 3);
      ctx.moveTo(px + 3 + L, py + TILE - 3); ctx.lineTo(px + 3, py + TILE - 3); ctx.lineTo(px + 3, py + TILE - 3 - L);
      ctx.stroke();
    }
  }
  // Hovered path.
  if (state.hover && state.reachable.has(keyOf(state.hover.x, state.hover.y)) && !active.hasMoved) {
    const path = state.reachable.get(keyOf(state.hover.x, state.hover.y)).path;
    ctx.strokeStyle = 'rgba(255,243,214,.95)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([2, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    path.forEach((p, i) => {
      const cx = p.x * TILE + 32;
      const cy = p.y * TILE + 32;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  void time;
}

function drawWeapon(ctx, unit, cx, cy, s) {
  const f = unit.facing;
  ctx.lineCap = 'round';
  switch (unit.silhouette) {
    case 'tower-shield':
      ctx.fillStyle = '#c8d6e2';
      ctx.beginPath();
      ctx.moveTo(cx + f * 9 * s, cy - 12 * s);
      ctx.lineTo(cx + f * 19 * s, cy - 10 * s);
      ctx.lineTo(cx + f * 19 * s, cy + 8 * s);
      ctx.lineTo(cx + f * 14 * s, cy + 15 * s);
      ctx.lineTo(cx + f * 9 * s, cy + 8 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = unit.color; ctx.lineWidth = 2.4 * s; ctx.stroke();
      ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(cx - f * 11 * s, cy - 4 * s); ctx.lineTo(cx - f * 19 * s, cy - 18 * s); ctx.stroke();
      break;
    case 'longbow':
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.4 * s;
      ctx.beginPath();
      ctx.arc(cx + f * 13 * s, cy - 6 * s, 16 * s, f > 0 ? -1.25 : Math.PI - 1.9, f > 0 ? 1.25 : Math.PI + 1.9, f < 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(245,240,220,.9)'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(cx + f * 18 * s, cy - 21 * s); ctx.lineTo(cx + f * 18 * s, cy + 9 * s); ctx.stroke();
      break;
    case 'tall-staff':
      ctx.strokeStyle = '#5b4128'; ctx.lineWidth = 3.2 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 13 * s, cy + 15 * s); ctx.lineTo(cx + f * 15 * s, cy - 26 * s); ctx.stroke();
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.arc(cx + f * 15 * s, cy - 29 * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,183,3,.35)';
      ctx.beginPath(); ctx.arc(cx + f * 15 * s, cy - 29 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'sun-mace':
      ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 3.2 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 11 * s, cy + 8 * s); ctx.lineTo(cx + f * 16 * s, cy - 13 * s); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(cx + f * 17 * s, cy - 17 * s, 6.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2 * s;
      for (let i = 0; i < 8; i += 1) {
        const a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(cx + f * 17 * s + Math.cos(a) * 8 * s, cy - 17 * s + Math.sin(a) * 8 * s);
        ctx.lineTo(cx + f * 17 * s + Math.cos(a) * 11.5 * s, cy - 17 * s + Math.sin(a) * 11.5 * s);
        ctx.stroke();
      }
      break;
    case 'twin-daggers':
      ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 2.8 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 10 * s, cy - 2 * s); ctx.lineTo(cx + f * 19 * s, cy - 11 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - f * 10 * s, cy + 2 * s); ctx.lineTo(cx - f * 18 * s, cy - 6 * s); ctx.stroke();
      break;
    case 'great-axe':
      ctx.strokeStyle = '#5b4128'; ctx.lineWidth = 3.4 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 10 * s, cy + 12 * s); ctx.lineTo(cx + f * 17 * s, cy - 20 * s); ctx.stroke();
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.moveTo(cx + f * 17 * s, cy - 24 * s);
      ctx.quadraticCurveTo(cx + f * 30 * s, cy - 18 * s, cx + f * 24 * s, cy - 4 * s);
      ctx.quadraticCurveTo(cx + f * 19 * s, cy - 12 * s, cx + f * 16 * s, cy - 10 * s);
      ctx.closePath(); ctx.fill();
      break;
    case 'spear-runner':
    case 'long-spear': {
      const len = unit.silhouette === 'long-spear' ? 34 : 27;
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(cx - f * 8 * s, cy + 10 * s); ctx.lineTo(cx + f * len * s, cy - 16 * s); ctx.stroke();
      ctx.fillStyle = '#e8eef4';
      ctx.beginPath();
      ctx.moveTo(cx + f * (len + 8) * s, cy - 19 * s);
      ctx.lineTo(cx + f * len * s, cy - 12 * s);
      ctx.lineTo(cx + f * (len - 2) * s, cy - 20 * s);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'horned-hood':
      ctx.strokeStyle = '#3d2b4f'; ctx.lineWidth = 3.2 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 12 * s, cy + 13 * s); ctx.lineTo(cx + f * 14 * s, cy - 22 * s); ctx.stroke();
      ctx.fillStyle = '#c39bff';
      ctx.beginPath(); ctx.arc(cx + f * 14 * s, cy - 25 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'censer':
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 10 * s, cy - 8 * s); ctx.lineTo(cx + f * 17 * s, cy + 4 * s); ctx.stroke();
      ctx.fillStyle = '#c9a227';
      ctx.beginPath(); ctx.arc(cx + f * 18 * s, cy + 8 * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,60,.85)';
      ctx.beginPath(); ctx.arc(cx + f * 18 * s, cy + 8 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'crowned-maul':
      ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(cx + f * 11 * s, cy + 13 * s); ctx.lineTo(cx + f * 18 * s, cy - 18 * s); ctx.stroke();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(cx + f * 18 * s - 8 * s, cy - 30 * s, 16 * s, 13 * s);
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 2.2 * s;
      ctx.strokeRect(cx + f * 18 * s - 8 * s, cy - 30 * s, 16 * s, 13 * s);
      break;
    default:
      break;
  }
}

export function drawUnitFigure(ctx, unit, cx, cy, scale = 1, time = 0) {
  const s = scale * (unit.classId === 'warden' ? 1.18 : unit.classId === 'brute' ? 1.1 : 1);
  const bob = Math.sin(time / 600 + unit.id * 1.7) * 1.1;
  const y = cy + bob;
  // Shadow + side ring.
  ctx.fillStyle = 'rgba(20,30,20,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 22 * s, 17 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#57c7e3' : '#ef6f6c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 22 * s, 18 * s, 7 * s, 0, 0, Math.PI * 2); ctx.stroke();
  // Cloak / body.
  const grad = ctx.createLinearGradient(cx, y - 18 * s, cx, y + 22 * s);
  grad.addColorStop(0, unit.color);
  grad.addColorStop(1, shade(unit.color, -38));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - 7 * s, y - 14 * s);
  ctx.quadraticCurveTo(cx - 15 * s, y + 8 * s, cx - 13 * s, y + 21 * s);
  ctx.lineTo(cx + 13 * s, y + 21 * s);
  ctx.quadraticCurveTo(cx + 15 * s, y + 8 * s, cx + 7 * s, y - 14 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Belt + chest emblem.
  ctx.fillStyle = unit.accent;
  ctx.fillRect(cx - 10 * s, y + 5 * s, 20 * s, 3.4 * s);
  ctx.beginPath(); ctx.arc(cx, y - 5 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill();
  drawWeapon(ctx, unit, cx, y, s);
  // Head.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(cx, y - 20 * s, 7.6 * s, 0, Math.PI * 2); ctx.fill();
  // Headgear per silhouette.
  ctx.fillStyle = shade(unit.color, -18);
  if (unit.silhouette === 'tower-shield' || unit.silhouette === 'long-spear') {
    ctx.beginPath(); ctx.arc(cx, y - 21 * s, 8.4 * s, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 8.4 * s, y - 21 * s, 16.8 * s, 3 * s);
    ctx.fillStyle = unit.accent;
    ctx.fillRect(cx - 1.6 * s, y - 33 * s, 3.2 * s, 8 * s);
  } else if (unit.silhouette === 'horned-hood' || unit.silhouette === 'tall-staff') {
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s, y - 14 * s);
    ctx.lineTo(cx, y - 34 * s);
    ctx.lineTo(cx + 9 * s, y - 14 * s);
    ctx.closePath(); ctx.fill();
    if (unit.silhouette === 'horned-hood') {
      ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 7 * s, y - 26 * s); ctx.quadraticCurveTo(cx - 15 * s, y - 30 * s, cx - 14 * s, y - 37 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 7 * s, y - 26 * s); ctx.quadraticCurveTo(cx + 15 * s, y - 30 * s, cx + 14 * s, y - 37 * s); ctx.stroke();
    }
  } else if (unit.silhouette === 'crowned-maul') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, y - 25 * s);
    ctx.lineTo(cx - 8 * s, y - 33 * s); ctx.lineTo(cx - 3 * s, y - 27 * s);
    ctx.lineTo(cx, y - 35 * s); ctx.lineTo(cx + 3 * s, y - 27 * s);
    ctx.lineTo(cx + 8 * s, y - 33 * s); ctx.lineTo(cx + 8 * s, y - 25 * s);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(cx, y - 22 * s, 8 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillRect(cx - 8 * s, y - 23 * s, 16 * s, 3.4 * s);
  }
  // Eyes.
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(cx + unit.facing * 2.6 * s, y - 19.5 * s, 1.25 * s, 0, Math.PI * 2); ctx.fill();
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

export function drawBoard(ctx, state, time) {
  const t = state.frozen ? 1200 : time;
  for (let y = 0; y < state.board.height; y += 1) {
    for (let x = 0; x < state.board.width; x += 1) {
      drawTerrainTile(ctx, tileAt(state.board, x, y), x, y, t);
    }
  }
  ctx.strokeStyle = 'rgba(24,38,26,.4)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= state.board.width; x += 1) {
    ctx.beginPath(); ctx.moveTo(x * TILE, 0); ctx.lineTo(x * TILE, state.board.height * TILE); ctx.stroke();
  }
  for (let y = 0; y <= state.board.height; y += 1) {
    ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(state.board.width * TILE, y * TILE); ctx.stroke();
  }

  drawOverlays(ctx, state, t);

  // Cursor brackets.
  if (state.cursor && state.phase === 'player') {
    const px = state.cursor.x * TILE;
    const py = state.cursor.y * TILE;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3.4;
    const L = 16;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + 2 + L); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px + 2 + L, py + 2);
    ctx.moveTo(px + TILE - 2 - L, py + 2); ctx.lineTo(px + TILE - 2, py + 2); ctx.lineTo(px + TILE - 2, py + 2 + L);
    ctx.moveTo(px + TILE - 2, py + TILE - 2 - L); ctx.lineTo(px + TILE - 2, py + TILE - 2); ctx.lineTo(px + TILE - 2 - L, py + TILE - 2);
    ctx.moveTo(px + 2 + L, py + TILE - 2); ctx.lineTo(px + 2, py + TILE - 2); ctx.lineTo(px + 2, py + TILE - 2 - L);
    ctx.stroke();
  }

  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const pos = state.animPositions.get(unit.id) || unit;
    const cx = pos.x * TILE + 32;
    const cy = pos.y * TILE + 34;
    if (unit.id === state.activeId && (state.phase === 'player' || state.phase === 'enemy')) {
      const pulse = state.frozen ? 0.85 : 0.65 + Math.sin(t / 280) * 0.3;
      ctx.strokeStyle = `rgba(255, 217, 102, ${pulse})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(cx, cy + 22, 23, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd966';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 52); ctx.lineTo(cx + 7, cy - 52); ctx.lineTo(cx, cy - 42);
      ctx.closePath(); ctx.fill();
    }
    if (state.previewTargetId === unit.id) {
      ctx.strokeStyle = '#ffdf6b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 27, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy - 6); ctx.lineTo(cx - 24, cy - 6);
      ctx.moveTo(cx + 24, cy - 6); ctx.lineTo(cx + 34, cy - 6);
      ctx.moveTo(cx, cy - 40); ctx.lineTo(cx, cy - 30);
      ctx.stroke();
    }
    drawUnitFigure(ctx, unit, cx, cy, 1, state.frozen ? 0 : t);
    // HP bar + class initial badge.
    const w = 44;
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = 'rgba(10,16,12,.78)';
    ctx.fillRect(cx - w / 2 - 1, cy - 46, w + 2, 8);
    ctx.fillStyle = unit.side === 'player' ? '#7fb069' : '#e07a5f';
    if (frac <= 0.32) ctx.fillStyle = '#ef476f';
    ctx.fillRect(cx - w / 2, cy - 45, w * frac, 6);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${unit.hp}`, cx, cy - 38.5);
    ctx.fillStyle = unit.side === 'player' ? '#1d4e63' : '#63201d';
    ctx.beginPath(); ctx.arc(cx + 21, cy + 20, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9.5px system-ui, sans-serif';
    ctx.fillText(unit.className.replace('The ', '').charAt(0), cx + 21, cy + 23.5);
    if (unit.shieldBonus > 0) {
      ctx.strokeStyle = 'rgba(140,210,255,.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 25, Math.PI * 0.9, Math.PI * 2.05); ctx.stroke();
    }
    if (unit.slowed > 0) {
      ctx.fillStyle = '#a8dadc';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText('SLOWED', cx, cy + 38);
    }
  }

  // Projectiles.
  for (const p of state.projectiles) {
    const x = (p.from.x + (p.to.x - p.from.x) * p.t) * TILE + 32;
    const y = (p.from.y + (p.to.y - p.from.y) * p.t) * TILE + 26 - Math.sin(p.t * Math.PI) * 26;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - (p.to.x - p.from.x) * 9, y - (p.to.y - p.from.y) * 9 + 5);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  // Floating combat text.
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const alpha = Math.max(0, 1 - f.age / 1400);
    ctx.font = `800 ${f.big ? 25 : 19}px system-ui, sans-serif`;
    ctx.strokeStyle = `rgba(10,14,10,${alpha})`;
    ctx.lineWidth = 4;
    const x = f.x * TILE + 32;
    const y = f.y * TILE + 8 - (f.age / 1400) * 30;
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color;
    ctx.globalAlpha = alpha;
    ctx.fillText(f.text, x, y);
    ctx.globalAlpha = 1;
  }
}
