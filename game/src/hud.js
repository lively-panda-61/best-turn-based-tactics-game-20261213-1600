// Side panel: objective, turn order, active unit card, preview and log.
import { terrainAt, unitAt } from './board.js';
import { livingUnits } from './units.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderTurnOrder(state, el) {
  el.innerHTML = state.queue.map((id, i) => {
    const u = state.units.find((unit) => unit.id === id);
    if (!u || !u.alive) return '';
    const cls = [u.side, id === state.activeId ? 'active' : '', i < state.turnIndex ? 'done' : ''].join(' ');
    return `<li class="${cls}"><span class="dot" style="background:${u.color}"></span>${esc(u.name)} <span class="hp">${u.hp}/${u.maxHp}</span></li>`;
  }).join('');
}

export function renderUnitCard(state, el) {
  const active = state.units.find((u) => u.id === state.activeId);
  const hovered = state.hover ? unitAt(state.units, state.hover.x, state.hover.y) : null;
  const unit = hovered || active;
  if (!unit) { el.innerHTML = '<h2>Unit</h2><p class="status-line">—</p>'; return; }
  const terrain = terrainAt(state.board, unit.x, unit.y);
  const isActivePlayer = active && unit.id === active.id && unit.side === 'player' && state.phase === 'player';
  const abilityReady = unit.cooldown <= 0;
  const status = [
    `${terrain.name}: ${terrain.blurb}`,
    unit.shieldBonus > 0 ? `Shieldwall active (+${unit.shieldBonus} defense).` : '',
    unit.slowed > 0 ? `Hamstrung: movement −${unit.slowed}.` : '',
    isActivePlayer
      ? (state.mode === 'ability'
        ? `Choose a target for ${unit.ability.name}. Esc cancels.`
        : unit.hasMoved
          ? 'Moved. Strike a red-ringed foe, use your ability, or Wait.'
          : 'Your move: blue tiles are reachable, red brackets are strike range.')
      : '',
  ].filter(Boolean).join(' ');
  el.innerHTML = `
    <h2>${hovered && hovered !== active ? 'Inspecting' : 'Active unit'}</h2>
    <div class="unit-head"><span class="name">${esc(unit.name)}</span><span class="cls">${esc(unit.className)} · ${unit.side === 'player' ? 'Bannerfall' : 'Ash raiders'}</span></div>
    <div class="hpbar ${unit.side}"><i style="width:${Math.round(unit.hp / unit.maxHp * 100)}%"></i></div>
    <div class="stats">
      <div><b>${unit.hp}/${unit.maxHp}</b><span>Health</span></div>
      <div><b>${unit.attack}</b><span>Attack</span></div>
      <div><b>${unit.defense + (unit.shieldBonus || 0)}</b><span>Defense</span></div>
      <div><b>${unit.move - (unit.slowed || 0)}</b><span>Move</span></div>
      <div><b>${unit.minRange}–${unit.maxRange}</b><span>Range</span></div>
    </div>
    <p class="status-line"><b>${esc(unit.ability.name)}</b>${abilityReady ? '' : ` (ready in ${unit.cooldown})`} — ${esc(unit.ability.blurb)}<br>${esc(status)}</p>
    ${isActivePlayer ? `<div class="action-row">
      <button type="button" class="ability" data-action="ability" ${abilityReady ? '' : 'disabled'}>✦ ${esc(unit.ability.name)} (Q)</button>
      <button type="button" data-action="undo" ${unit.hasMoved && state.undoSquare ? '' : 'disabled'}>Undo move</button>
      <button type="button" class="primary" data-action="wait">Wait ⏎</button>
    </div>` : ''}`;
}

export function renderPreview(state, el) {
  const p = state.preview;
  if (!p) {
    const terrain = state.hover ? terrainAt(state.board, state.hover.x, state.hover.y) : null;
    el.innerHTML = terrain
      ? `<h2>Terrain</h2><div class="preview-title">${esc(terrain.name)}</div><p class="preview-note">${esc(terrain.blurb)}</p>`
      : '';
    return;
  }
  if (p.kind === 'heal') {
    el.innerHTML = `
      <h2>Mend preview</h2>
      <div class="preview-title">${esc(p.attacker.name)} → ${esc(p.defender.name)}</div>
      <div class="preview-nums"><div><b>+${p.amount} HP</b><span>restored</span></div>
      <div><b>${p.defender.hp} → ${Math.min(p.defender.maxHp, p.defender.hp + p.amount)}</b><span>health</span></div></div>
      <p class="preview-note">Click again (or Enter) to mend. Esc cancels.</p>`;
    return;
  }
  const reasons = p.preview.reasons.length
    ? `<ul class="preview-reasons">${p.preview.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`
    : '<p class="preview-note">Clean shot — no cover, no flank.</p>';
  el.innerHTML = `
    <h2>${p.ability ? `${esc(p.ability)} preview` : 'Damage preview'}</h2>
    <div class="preview-title">${esc(p.attacker.name)} → ${esc(p.defender.name)} (${p.defender.hp} HP)</div>
    <div class="preview-nums">
      <div><b>${p.preview.hitChance}%</b><span>to hit</span></div>
      <div><b>${p.preview.minDamage}–${p.preview.maxDamage}</b><span>damage</span></div>
      <div><b>${p.preview.critChance}%</b><span>critical ×1.5</span></div>
    </div>
    ${reasons}
    <p class="preview-note">${p.preview.kills ? '<b>Even the weakest hit kills.</b> ' : ''}Click again (or Enter) to strike. Esc cancels.</p>`;
}

export function renderLog(state, el) {
  el.innerHTML = state.log.slice(-6).map((entry) =>
    `<li class="${entry.kind || ''}">${esc(entry.text)}</li>`).join('');
  el.scrollTop = el.scrollHeight;
}

export function renderHud(state, els) {
  els.mapTitle.textContent = state.map.title;
  els.objective.textContent = state.map.objective;
  els.roundChip.textContent = `Round ${state.round}`;
  const foes = livingUnits(state.units, 'enemy').length;
  els.foesChip.textContent = `${foes} foe${foes === 1 ? '' : 's'} remain`;
  renderTurnOrder(state, els.turnOrder);
  renderUnitCard(state, els.unitCard);
  renderPreview(state, els.previewCard);
  renderLog(state, els.log);
}
