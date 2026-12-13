// Bannerfall Tactics — game state machine and turn flow.
import { MAPS } from './config.js';
import { createBoard, reachableTiles, attackTiles, unitAt, keyOf, manhattan, tileAt } from './board.js';
import { createUnits, initiativeOrder, livingUnits, applyDamage, applyHeal } from './units.js';
import { previewAttack, resolveAttack, previewHeal } from './combat.js';
import { chooseEnemyAction } from './enemy-ai.js';
import { drawBoard } from './render.js';
import { renderHud } from './hud.js';
import { attachInput } from './input.js';
import { sfx, setSoundEnabled, soundEnabled } from './audio.js';

const els = {
  canvas: document.getElementById('board'),
  mapTitle: document.getElementById('map-title'),
  objective: document.getElementById('objective'),
  roundChip: document.getElementById('round-chip'),
  foesChip: document.getElementById('foes-chip'),
  turnOrder: document.getElementById('turn-order'),
  unitCard: document.getElementById('unit-card'),
  previewCard: document.getElementById('preview-card'),
  log: document.getElementById('log'),
  banner: document.getElementById('banner'),
  overlay: document.getElementById('overlay'),
  soundBtn: document.getElementById('sound-btn'),
};
const ctx = els.canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mapIndex: 0, map: MAPS[0], board: createBoard(MAPS[0]), units: [],
  queue: [], turnIndex: 0, round: 1, activeId: null,
  phase: 'menu', mode: 'move', reachable: new Map(), attackRing: [],
  abilityTiles: [], hover: null, cursor: null, preview: null, previewTargetId: null,
  log: [], floaters: [], projectiles: [], animPositions: new Map(),
  undoSquare: null, busy: false, frozen: Boolean(shot), kills: 0,
};

const activeUnit = () => state.units.find((u) => u.id === state.activeId);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, state.frozen ? 0 : ms));

function log(text, kind = '') {
  state.log.push({ text, kind });
  refresh();
}
function refresh() { renderHud(state, els); }

function showBanner(text, ms = 1100) {
  if (state.frozen) return;
  els.banner.textContent = text;
  els.banner.hidden = false;
  setTimeout(() => { els.banner.hidden = true; }, ms);
}

function addFloater(unit, text, color, big = false) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color, big, age: state.frozen ? 120 : 0 });
}

function startMap(index, { menu = false } = {}) {
  state.mapIndex = index;
  state.map = MAPS[index];
  state.board = createBoard(state.map);
  state.units = createUnits(state.map);
  state.round = 1;
  state.queue = initiativeOrder(state.units).map((u) => u.id);
  state.turnIndex = 0;
  state.log = [];
  state.floaters = [];
  state.projectiles = [];
  state.preview = null;
  state.previewTargetId = null;
  state.kills = 0;
  log(`${state.map.title} — ${state.map.objective}`, 'turn');
  if (menu) {
    state.phase = 'menu';
    state.activeId = state.queue[0];
    showMenu();
    refresh();
    return;
  }
  els.overlay.hidden = true;
  beginTurn();
}

function showMenu() {
  els.overlay.innerHTML = `
    <div class="overlay-card">
      <h2>Bannerfall Tactics</h2>
      <p>The ash raiders burned the ford-banner and took the shrine road. Lead five heroes —
      knight, archer, ember mage, cleric and scout — through three maps where
      <b>forest cover, high ground, bridges and flanking</b> decide every blow.</p>
      <div class="roster">
        <span>🛡 Bram · Shieldwall</span><span>🏹 Wren · Arrow Volley</span>
        <span>🔥 Sable · Ember Nova</span><span>✦ Odile · Mend</span><span>🗡 Pip · Hamstring</span>
      </div>
      <p>Fastest unit acts first. Move on blue tiles, preview every strike before you commit,
      and read the log when a shot misses — it tells you why.</p>
      <div class="overlay-actions">
        <button type="button" class="primary" data-overlay="start">Begin the campaign</button>
        <button type="button" data-overlay="map1">Map II · Shrine</button>
        <button type="button" data-overlay="map2">Map III · Warden</button>
      </div>
    </div>`;
  els.overlay.hidden = false;
}

function showHelp() {
  els.overlay.innerHTML = `
    <div class="overlay-card">
      <h2>How to play</h2>
      <ul>
        <li><b>Turn order</b> (right) is by speed — heroes and raiders interleave.</li>
        <li><b>Move</b> on blue tiles; forest, ruins and hills cost 2, rivers are impassable except bridges.</li>
        <li><b>Strike:</b> click a foe inside the red brackets to see hit %, damage and every modifier — click again to commit.</li>
        <li><b>Cover:</b> forest −20% to be hit, ruins −25%. Shots through trees lose another 15%.</li>
        <li><b>Flank:</b> an ally beside your target adds +15% hit and bonus damage (Pip the scout: +5).</li>
        <li><b>High ground &amp; ember vents</b> add damage. Shrines mend their holder each turn.</li>
        <li><b>Abilities</b> (Q) combine: Shieldwall guards the line, Volley splashes, Nova clears a knot, Mend sustains, Hamstring slows a brute.</li>
        <li>Keys: arrows/WASD cursor, Enter confirm, Tab next target, Space wait, Esc cancel.</li>
      </ul>
      <div class="overlay-actions"><button type="button" class="primary" data-overlay="close">Back to battle</button></div>
    </div>`;
  els.overlay.hidden = false;
}

function endOverlay(won) {
  const survivors = livingUnits(state.units, 'player');
  const last = state.mapIndex === MAPS.length - 1;
  els.overlay.innerHTML = `
    <div class="overlay-card">
      <h2>${won ? (last ? '🏆 The banner flies again' : 'Victory!') : 'The banner falls…'}</h2>
      <p>${won
        ? `${state.map.title} is yours in ${state.round} rounds. ${survivors.length} of 5 heroes still stand: ${survivors.map((u) => u.name).join(', ')}.`
        : `Your heroes fell on ${state.map.title} in round ${state.round}. Use cover, flank together, and mend early.`}</p>
      <div class="overlay-actions">
        ${won && !last ? '<button type="button" class="primary" data-overlay="next">Next map →</button>' : ''}
        ${won && last ? '<button type="button" class="primary" data-overlay="again">Play the campaign again</button>' : ''}
        <button type="button" data-overlay="retry">${won ? 'Replay this map' : 'Try again'}</button>
        <button type="button" data-overlay="menu">Menu</button>
      </div>
    </div>`;
  els.overlay.hidden = false;
}

function checkEnd() {
  if (livingUnits(state.units, 'enemy').length === 0) {
    state.phase = 'over';
    sfx.victory();
    log('All foes defeated!', 'good');
    endOverlay(true);
    refresh();
    return true;
  }
  if (livingUnits(state.units, 'player').length === 0) {
    state.phase = 'over';
    sfx.defeat();
    endOverlay(false);
    refresh();
    return true;
  }
  return false;
}

function computeOverlays(unit) {
  state.reachable = unit.hasMoved ? new Map() : reachableTiles(state.board, state.units, unit);
  state.attackRing = attackTiles(state.board, unit, unit.x, unit.y);
  const abilityRange = unit.ability.id === 'volley'
    ? { minRange: 2, maxRange: 3 }
    : unit.ability.id === 'mend'
      ? { minRange: 0, maxRange: 3 }
      : { minRange: 1, maxRange: 1 };
  state.abilityTiles = attackTiles(state.board, { ...unit, ...abilityRange }, unit.x, unit.y);
}

function beginTurn() {
  if (checkEnd()) return;
  // Advance past the fallen; wrap into a new round when the queue ends.
  while (state.turnIndex < state.queue.length) {
    const unit = state.units.find((u) => u.id === state.queue[state.turnIndex]);
    if (unit && unit.alive) break;
    state.turnIndex += 1;
  }
  if (state.turnIndex >= state.queue.length) {
    state.round += 1;
    state.queue = initiativeOrder(state.units).map((u) => u.id);
    state.turnIndex = 0;
    log(`— Round ${state.round} —`, 'turn');
    showBanner(`Round ${state.round}`, 800);
    beginTurn();
    return;
  }
  const unit = activeUnitFromQueue();
  state.activeId = unit.id;
  unit.hasMoved = false;
  state.mode = 'move';
  state.preview = null;
  state.previewTargetId = null;
  state.undoSquare = null;
  state.cursor = { x: unit.x, y: unit.y };
  if (unit.cooldown > 0) unit.cooldown -= 1;
  // Shieldwall lasts until the knight who raised it acts again.
  for (const u of state.units) {
    if (u.shieldSourceId === unit.id) { u.shieldBonus = 0; u.shieldSourceId = null; }
  }
  if (tileAt(state.board, unit.x, unit.y) === 'S' && unit.hp < unit.maxHp) {
    const healed = applyHeal(unit, 4);
    addFloater(unit, `+${healed} shrine`, '#ffe9a8');
    log(`${unit.name} is mended by the shrine (+${healed} HP).`, 'good');
  }
  log(`${unit.name} (${unit.className}) acts.`, 'turn');
  computeOverlays(unit);
  if (unit.side === 'player') {
    state.phase = 'player';
    sfx.turn();
    refresh();
  } else {
    state.phase = 'enemy';
    refresh();
    runEnemyTurn(unit);
  }
}

function activeUnitFromQueue() {
  return state.units.find((u) => u.id === state.queue[state.turnIndex]);
}

function endTurn() {
  const unit = activeUnit();
  if (unit) unit.slowed = 0;
  state.preview = null;
  state.previewTargetId = null;
  state.turnIndex += 1;
  beginTurn();
}

async function animateMove(unit, path) {
  if (!path || path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i += 1) {
    const from = path[i - 1];
    const to = path[i];
    unit.facing = to.x > from.x ? 1 : to.x < from.x ? -1 : unit.facing;
    const steps = state.frozen ? 1 : 7;
    for (let s = 1; s <= steps; s += 1) {
      state.animPositions.set(unit.id, {
        x: from.x + (to.x - from.x) * s / steps,
        y: from.y + (to.y - from.y) * s / steps,
      });
      await wait(20);
    }
  }
  state.animPositions.delete(unit.id);
  unit.x = path[path.length - 1].x;
  unit.y = path[path.length - 1].y;
}

async function animateAttack(attacker, defender, ranged) {
  attacker.facing = defender.x >= attacker.x ? 1 : -1;
  if (ranged) {
    const projectile = {
      from: { x: attacker.x, y: attacker.y }, to: { x: defender.x, y: defender.y },
      t: 0, color: attacker.classId === 'mage' || attacker.classId === 'hexer' ? '#ffb703' : '#f6ecd2',
    };
    state.projectiles.push(projectile);
    for (let s = 0; s <= 10; s += 1) { projectile.t = s / 10; await wait(26); }
    state.projectiles = state.projectiles.filter((p) => p !== projectile);
  } else {
    const dx = Math.sign(defender.x - attacker.x) * 0.32;
    const dy = Math.sign(defender.y - attacker.y) * 0.32;
    state.animPositions.set(attacker.id, { x: attacker.x + dx, y: attacker.y + dy });
    await wait(150);
    state.animPositions.delete(attacker.id);
    await wait(90);
  }
}

function reportResult(result, defender) {
  log(result.message, result.hit ? (defender.side === 'enemy' ? 'good' : 'bad') : '');
  if (result.hit) {
    addFloater(defender, `-${result.damage}${result.crit ? ' CRIT' : ''}`, result.crit ? '#ffd166' : '#ffffff', result.crit);
    if (result.crit) sfx.crit(); else sfx.hit();
    if (result.killed) { sfx.death(); addFloater(defender, 'FALLEN', '#ef6f6c', true); }
  } else {
    addFloater(defender, 'MISS', '#a8dadc', true);
    sfx.miss();
  }
}

async function performAttack(attacker, defender, options = {}) {
  await animateAttack(attacker, defender, manhattan(attacker, defender) > 1);
  const result = resolveAttack(state.board, state.units, attacker, defender, Math.random, options);
  reportResult(result, defender);
  refresh();
  await wait(420);
  return result;
}

async function playerMoveTo(tile) {
  const unit = activeUnit();
  const entry = state.reachable.get(keyOf(tile.x, tile.y));
  if (!entry || state.busy) return;
  state.busy = true;
  state.undoSquare = { x: unit.x, y: unit.y };
  state.preview = null;
  state.previewTargetId = null;
  await animateMove(unit, entry.path);
  unit.hasMoved = true;
  state.cursor = { x: unit.x, y: unit.y };
  computeOverlays(unit);
  state.busy = false;
  log(`${unit.name} moves to ${tileLabel(tile)} (${terrainName(tile)}).`);
  refresh();
}

const tileLabel = (t) => `${String.fromCharCode(65 + t.x)}${t.y + 1}`;
function terrainName(t) {
  return { '.': 'meadow', F: 'pine forest', R: 'ruins', '^': 'high ground', '~': 'river', B: 'bridge', S: 'shrine', L: 'ember vent' }[tileAt(state.board, t.x, t.y)] || '';
}

function setPreview(target, ability = null) {
  const unit = activeUnit();
  if (!unit || !target) { state.preview = null; state.previewTargetId = null; refresh(); return; }
  if (ability === 'mend') {
    state.preview = { kind: 'heal', attacker: unit, defender: target, amount: previewHeal(unit, target).amount };
  } else {
    const options = ability === 'volley' ? { scale: 0.7 } : {};
    state.preview = {
      kind: 'attack', attacker: unit, defender: target, ability: ability ? unit.ability.name : null,
      preview: previewAttack(state.board, state.units, unit, target, options),
    };
  }
  state.previewTargetId = target.id;
  sfx.select();
  refresh();
}

async function confirmPreview() {
  const p = state.preview;
  const unit = activeUnit();
  if (!p || !unit || state.busy) return;
  state.busy = true;
  state.preview = null;
  state.previewTargetId = null;
  if (p.kind === 'heal') {
    unit.cooldown = unit.ability.cooldown;
    const healed = applyHeal(p.defender, p.amount);
    addFloater(p.defender, `+${healed}`, '#b7e2a8', true);
    sfx.heal();
    log(`${unit.name} mends ${p.defender.name} for ${healed} HP.`, 'good');
    refresh();
    await wait(450);
  } else if (state.mode === 'ability' && unit.ability.id === 'volley') {
    unit.cooldown = unit.ability.cooldown;
    sfx.ability();
    const victims = livingUnits(state.units, 'enemy')
      .filter((u) => manhattan(u, p.defender) <= 1);
    log(`${unit.name} looses an Arrow Volley over ${p.defender.name}!`, 'good');
    for (const victim of victims) await performAttack(unit, victim, { scale: 0.7 });
  } else if (state.mode === 'ability' && unit.ability.id === 'hamstring') {
    unit.cooldown = unit.ability.cooldown;
    const result = await performAttack(unit, p.defender);
    if (result.hit && p.defender.alive) {
      p.defender.slowed = 2;
      log(`${p.defender.name} is hamstrung: movement −2 next turn.`, 'good');
    }
  } else {
    await performAttack(unit, p.defender);
  }
  state.busy = false;
  if (!checkEnd()) endTurn();
}

async function useInstantAbility() {
  const unit = activeUnit();
  if (!unit || state.busy || unit.cooldown > 0) return;
  state.busy = true;
  unit.cooldown = unit.ability.cooldown;
  sfx.ability();
  if (unit.ability.id === 'shieldwall') {
    const guarded = livingUnits(state.units, 'player')
      .filter((u) => manhattan(u, unit) <= 1);
    for (const ally of guarded) { ally.shieldBonus = 3; ally.shieldSourceId = unit.id; }
    addFloater(unit, 'SHIELDWALL', '#8cd2ff', true);
    log(`${unit.name} raises Shieldwall over ${guarded.map((u) => u.name).join(', ')} (+3 defense).`, 'good');
    refresh();
    await wait(500);
  } else if (unit.ability.id === 'nova') {
    const victims = livingUnits(state.units, 'enemy').filter((u) => manhattan(u, unit) === 1);
    addFloater(unit, 'EMBER NOVA', '#ffb703', true);
    log(`${unit.name} unleashes Ember Nova!`, 'good');
    for (const victim of victims) {
      const survived = applyDamage(victim, 7);
      addFloater(victim, '-7', '#ffb703', true);
      log(`Ember Nova burns ${victim.name} for 7${survived ? '' : ` — ${victim.name} falls!`}`, 'good');
    }
    if (!victims.length) log('Ember Nova scorches empty ground — no foe was adjacent.', 'bad');
    sfx.hit();
    refresh();
    await wait(550);
  }
  state.busy = false;
  if (!checkEnd()) endTurn();
}

function armAbility() {
  const unit = activeUnit();
  if (!unit || unit.side !== 'player' || state.phase !== 'player' || state.busy) return;
  if (unit.cooldown > 0) { log(`${unit.ability.name} is ready in ${unit.cooldown} turn(s).`); return; }
  if (unit.ability.target === 'self') { useInstantAbility(); return; }
  state.mode = state.mode === 'ability' ? 'move' : 'ability';
  state.preview = null;
  state.previewTargetId = null;
  log(state.mode === 'ability'
    ? `${unit.name} prepares ${unit.ability.name} — choose a target in the violet brackets.`
    : `${unit.name} lowers the ability.`);
  refresh();
}

async function runEnemyTurn(unit) {
  await wait(520);
  if (state.phase !== 'enemy' || !unit.alive) return;
  const plan = chooseEnemyAction(state.board, state.units, unit);
  if (plan && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
    await animateMove(unit, plan.path);
    computeOverlays(unit);
    refresh();
    await wait(220);
  }
  if (plan?.healTargetId) {
    const ally = state.units.find((u) => u.id === plan.healTargetId);
    if (ally?.alive) {
      const healed = applyHeal(ally, unit.heal);
      addFloater(ally, `+${healed}`, '#ffb3b0', true);
      sfx.heal();
      log(`${unit.name} mends ${ally.name} for ${healed} HP.`, 'bad');
      refresh();
      await wait(480);
    }
  } else if (plan?.targetId) {
    const target = state.units.find((u) => u.id === plan.targetId);
    if (target?.alive) await performAttack(unit, target);
  } else {
    log(`${unit.name} advances and waits.`);
    await wait(260);
  }
  if (!checkEnd()) endTurn();
}

function onTile(tile) {
  if (state.phase !== 'player' || state.busy) return;
  const unit = activeUnit();
  if (!unit) return;
  state.cursor = tile;
  const clicked = unitAt(state.units, tile.x, tile.y);

  if (state.mode === 'ability') {
    if (clicked && unit.ability.id === 'mend' && clicked.side === 'player' && manhattan(unit, clicked) <= 3) {
      if (state.previewTargetId === clicked.id) confirmPreview();
      else setPreview(clicked, 'mend');
    } else if (clicked && clicked.side === 'enemy' &&
      state.abilityTiles.some((t) => t.x === tile.x && t.y === tile.y)) {
      if (state.previewTargetId === clicked.id) confirmPreview();
      else setPreview(clicked, unit.ability.id);
    } else {
      state.mode = 'move';
      state.preview = null;
      state.previewTargetId = null;
      refresh();
    }
    return;
  }

  if (clicked && clicked.side === 'enemy' &&
    manhattan(unit, clicked) >= unit.minRange && manhattan(unit, clicked) <= unit.maxRange) {
    if (state.previewTargetId === clicked.id) confirmPreview();
    else setPreview(clicked);
    return;
  }
  if (clicked && clicked.id === unit.id) {
    state.preview = null;
    state.previewTargetId = null;
    refresh();
    return;
  }
  if (!unit.hasMoved && state.reachable.has(keyOf(tile.x, tile.y))) {
    playerMoveTo(tile);
    return;
  }
  state.preview = null;
  state.previewTargetId = null;
  refresh();
}

function onHover(tile) {
  state.hover = tile;
  if (tile && state.phase === 'player') state.cursor = tile;
  refresh();
}

function cycleTarget() {
  const unit = activeUnit();
  if (!unit || state.phase !== 'player') return;
  const targets = livingUnits(state.units, 'enemy')
    .filter((u) => manhattan(unit, u) >= unit.minRange && manhattan(unit, u) <= unit.maxRange);
  if (!targets.length) return;
  const idx = targets.findIndex((u) => u.id === state.previewTargetId);
  const next = targets[(idx + 1) % targets.length];
  state.cursor = { x: next.x, y: next.y };
  state.hover = state.cursor;
  setPreview(next, state.mode === 'ability' ? unit.ability.id : null);
}

attachInput(els.canvas, {
  onHover,
  onTile,
  onCursorMove(dx, dy) {
    if (state.phase !== 'player') return;
    const c = state.cursor || { x: 0, y: 0 };
    state.cursor = {
      x: Math.max(0, Math.min(11, c.x + dx)),
      y: Math.max(0, Math.min(8, c.y + dy)),
    };
    state.hover = state.cursor;
    refresh();
  },
  onConfirm() {
    if (state.preview) confirmPreview();
    else if (state.cursor) onTile(state.cursor);
  },
  onWait() {
    if (state.phase === 'player' && !state.busy) {
      log(`${activeUnit().name} waits.`);
      endTurn();
    }
  },
  onAbility: armAbility,
  onCancel() {
    state.mode = 'move';
    state.preview = null;
    state.previewTargetId = null;
    if (!els.overlay.hidden && state.phase !== 'menu' && state.phase !== 'over') els.overlay.hidden = true;
    refresh();
  },
  onCycleTarget: cycleTarget,
  onHelp: showHelp,
});

els.unitCard.addEventListener('click', (event) => {
  const action = event.target.dataset?.action;
  if (!action) return;
  const unit = activeUnit();
  if (action === 'ability') armAbility();
  if (action === 'wait' && state.phase === 'player' && !state.busy) {
    log(`${unit.name} waits.`);
    endTurn();
  }
  if (action === 'undo' && unit?.hasMoved && state.undoSquare && !state.busy) {
    unit.x = state.undoSquare.x;
    unit.y = state.undoSquare.y;
    unit.hasMoved = false;
    state.undoSquare = null;
    state.preview = null;
    state.previewTargetId = null;
    computeOverlays(unit);
    log(`${unit.name} steps back — move undone.`);
    refresh();
  }
});

els.overlay.addEventListener('click', (event) => {
  const action = event.target.dataset?.action || event.target.dataset?.overlay;
  if (!action) return;
  if (action === 'start') startMap(0);
  if (action === 'map1') startMap(1);
  if (action === 'map2') startMap(2);
  if (action === 'next') startMap(state.mapIndex + 1);
  if (action === 'retry') startMap(state.mapIndex);
  if (action === 'again') startMap(0);
  if (action === 'menu') startMap(state.mapIndex, { menu: true });
  if (action === 'close') els.overlay.hidden = true;
});

document.getElementById('help-btn').addEventListener('click', showHelp);
document.getElementById('restart-btn').addEventListener('click', () => startMap(state.mapIndex));
els.soundBtn.addEventListener('click', () => {
  setSoundEnabled(!soundEnabled());
  els.soundBtn.textContent = `Sound: ${soundEnabled() ? 'on' : 'off'}`;
});

// --- Deterministic screenshot staging (real game state, posed mid-battle) ---
function place(name, x, y, hp) {
  const unit = state.units.find((u) => u.name === name);
  unit.x = x; unit.y = y;
  if (hp) unit.hp = hp;
  return unit;
}
function stageShot(name) {
  if (name === 'cover') {
    startMap(0);
    place('Bram', 6, 4, 29); place('Wren', 5, 3, 22); place('Sable', 5, 5, 17);
    place('Odile', 4, 4, 24); place('Pip', 6, 6, 19);
    place('Ghor', 7, 4, 27); place('Vex', 8, 2, 22); place('Mother Ash', 10, 3, 20);
    place('Dain', 8, 5, 24); place('Rook', 8, 7, 15); place('Sister Cinder', 9, 6, 22);
    state.round = 3;
    state.queue = initiativeOrder(state.units).map((u) => u.id);
    const bram = state.units.find((u) => u.name === 'Bram');
    state.turnIndex = state.queue.indexOf(bram.id);
    state.activeId = bram.id;
    state.phase = 'player';
    computeOverlays(bram);
    state.hover = { x: 7, y: 4 };
    state.cursor = { x: 7, y: 4 };
    state.log = [
      { text: 'Mother Ash misses Sable — forest cover −20% to hit.', kind: 'good' },
      { text: 'Bram (Knight) acts.', kind: 'turn' },
    ];
    setPreview(state.units.find((u) => u.name === 'Ghor'));
  } else if (name === 'preview') {
    startMap(0);
    place('Wren', 4, 3, 22); place('Bram', 6, 4, 31); place('Sable', 3, 5, 20);
    place('Odile', 2, 4, 24); place('Pip', 5, 6, 21);
    place('Mother Ash', 6, 3, 14); place('Ghor', 8, 4, 30); place('Dain', 8, 5, 28);
    place('Vex', 9, 2, 22); place('Rook', 8, 7, 22); place('Sister Cinder', 10, 6, 18);
    state.round = 2;
    state.queue = initiativeOrder(state.units).map((u) => u.id);
    const wren = state.units.find((u) => u.name === 'Wren');
    state.turnIndex = state.queue.indexOf(wren.id);
    state.activeId = wren.id;
    state.phase = 'player';
    state.mode = 'ability';
    computeOverlays(wren);
    state.hover = { x: 6, y: 3 };
    state.cursor = { x: 6, y: 3 };
    state.log = [
      { text: 'Bram holds the bridge foot, shield raised.', kind: 'good' },
      { text: 'Wren prepares Arrow Volley — choose a target in the violet brackets.', kind: 'turn' },
    ];
    setPreview(state.units.find((u) => u.name === 'Mother Ash'), 'volley');
  } else if (name === 'terrain') {
    startMap(1);
    place('Pip', 5, 2, 16); place('Bram', 5, 4, 30); place('Wren', 3, 5, 22);
    place('Sable', 7, 5, 20); place('Odile', 6, 6, 24);
    place('Dain', 6, 2, 21); place('Mother Ash', 8, 3, 20); place('Ghor', 5, 5, 33);
    place('Vex', 2, 4, 22); place('Rook', 9, 4, 19); place('Sister Cinder', 8, 1, 22);
    state.round = 4;
    state.queue = initiativeOrder(state.units).map((u) => u.id);
    const bram = state.units.find((u) => u.name === 'Bram');
    state.turnIndex = state.queue.indexOf(bram.id);
    state.activeId = bram.id;
    state.phase = 'player';
    computeOverlays(bram);
    state.hover = { x: 5, y: 5 };
    state.cursor = { x: 5, y: 5 };
    state.log = [
      { text: 'Pip is mended by the shrine (+4 HP).', kind: 'good' },
      { text: 'Ghor blocks the bridge foot — no cover for either of you.', kind: '' },
      { text: 'Bram (Knight) acts.', kind: 'turn' },
    ];
    setPreview(state.units.find((u) => u.name === 'Ghor'));
  } else if (name === 'victory') {
    startMap(2);
    place('Bram', 2, 1, 18); place('Wren', 9, 1, 14); place('Sable', 2, 7, 11);
    place('Odile', 9, 7, 20); place('Pip', 10, 4, 9);
    for (const enemy of livingUnits(state.units, 'enemy')) { enemy.hp = 0; enemy.alive = false; }
    state.round = 7;
    state.queue = initiativeOrder(state.units).map((u) => u.id);
    state.turnIndex = 0;
    state.activeId = state.queue[0];
    state.phase = 'over';
    state.log = [
      { text: 'Sable unleashes Ember Nova!', kind: 'good' },
      { text: 'Ember Nova burns The Ember Warden for 7 — The Ember Warden falls!', kind: 'good' },
      { text: 'All foes defeated!', kind: 'good' },
    ];
    endOverlay(true);
    refresh();
  }
}

if (shot) stageShot(shot);
else startMap(0, { menu: true });
refresh();

let lastFrame = performance.now();
function frame(now) {
  const dt = now - lastFrame;
  lastFrame = now;
  if (!state.frozen) {
    for (const floater of state.floaters) floater.age += dt;
    state.floaters = state.floaters.filter((f) => f.age < 1400);
  }
  drawBoard(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
