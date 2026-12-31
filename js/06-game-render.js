let prevColWidths = Array.of();
let colAnimRaf = 0;
let cachedTheadSig = '';
let cachedDockSig = '';

function resetScoreTableCache() {
  cachedTheadSig = '';
  cachedDockSig = '';
  prevColWidths = Array.of();
  const dock = document.getElementById('mobile-bottom-dock');
  if (dock) dock.innerHTML = '';
}

function resolveEquippedVisuals(playerObj) {
  let eq = (playerObj && playerObj.equipped) ? playerObj.equipped : null;
  if (!eq && typeof isUserLoggedIn === 'function' && isUserLoggedIn() && authState.profile) {
    if (!playerObj || !playerObj.peerId || playerObj.peerId === authState.user.uid) {
      eq = authState.profile.equipped;
    }
  }
  eq = eq || {};

  const dParts = (eq.diceSkin || 'classic').split('__');
  const diceSkin = dParts.at(0);
  const diceSpec = dParts.at(1) === 'special'
    ? (eq.diceVariant || (typeof getProfileSpecialVariant === 'function' && authState.profile ? getProfileSpecialVariant(authState.profile, diceSkin) : 'gold'))
    : '';

  const fParts = (eq.nickEffect || eq.nickBg || 'default').split('__');
  const nickEffect = fParts.at(0);
  const fxSpec = fParts.at(1) === 'special'
    ? (eq.fxVariant || (typeof getProfileSpecialVariant === 'function' && authState.profile ? getProfileSpecialVariant(authState.profile, nickEffect) : 'gold'))
    : '';

  const eParts = (eq.nickEmoji || '').split('__');
  const emBaseId = eParts.at(0);
  const emSpec = eParts.at(1) === 'special'
    ? (eq.emVariant || (typeof getProfileSpecialVariant === 'function' && authState.profile ? getProfileSpecialVariant(authState.profile, emBaseId) : 'gold'))
    : '';

  const fxHtml = (nickEffect && nickEffect !== 'default' && typeof buildNickEffectLayerHtml === 'function')
    ? buildNickEffectLayerHtml(nickEffect, fxSpec, 6)
    : '';
  const emojiHtml = (emBaseId && typeof getStatusIconHtml === 'function') ? getStatusIconHtml(emBaseId) : '';

  return { diceSkin, diceSpec, nickEffect, fxSpec, fxHtml, emojiHtml, emSpec };
}

function isPlayerProfileClickable(playerObj) {
  if (!playerObj || typeof playerObj.peerId !== 'string') return false;
  return playerObj.peerId.length > 0 && !playerObj.peerId.startsWith('guest_');
}

function renderDice(animate = false) {
  const isPhys = state.mode === 'physical';
  if (!isPhys && typeof syncScene3DDice === 'function') syncScene3DDice(animate);

  const container = document.getElementById('dice-container');
  if (!container) return;
  const isMobile = window.innerWidth <= 820;

  if (typeof THREE !== 'undefined' && !isPhys) {
    if (!isMobile) {
      container.innerHTML = '';
      container.style.display = 'none';
    } else {
      container.style.display = 'block';
      container.style.height = '148px';
    }
    return;
  }

  container.style.display = 'flex';
  container.style.height = '';
  container.innerHTML = '';

  const activePlayer = state.players.at(state.currentPlayerIndex);
  const vis = resolveEquippedVisuals(activePlayer);
  container.className = 'dice-container dice-skin-' + vis.diceSkin + (vis.diceSpec ? (' special-' + vis.diceSpec) : '');

  const hasPreview = Array.isArray(state.previewIndices) && state.previewIndices.length > 0;
  const wobbleIdx = typeof state.wobbleDieIndex === 'number' ? state.wobbleDieIndex : -1;
  state.wobbleDieIndex = -1;

  state.dice.forEach((value, idx) => {
    const slot = document.createElement('div');
    slot.className = 'die-slot';

    if (isPhys) {
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'scroll-arrow';
      upBtn.textContent = '▲';
      upBtn.disabled = !state.hasRolledThisTurn || state.held.at(idx);
      upBtn.addEventListener('click', () => shiftDieValue(idx, 1));
      slot.appendChild(upBtn);

      slot.addEventListener('wheel', (e) => {
        if (!state.hasRolledThisTurn || state.held.at(idx)) return;
        e.preventDefault();
        shiftDieValue(idx, e.deltaY < 0 ? 1 : -1);
      }, { passive: false });
    }
    const dieEl = document.createElement('div');
    dieEl.className = 'die';
    if (vis.diceSkin === 'dice_puzzle') dieEl.dataset.face = String(value);
    if (!state.hasRolledThisTurn) dieEl.classList.add('unrolled');
    if (state.held.at(idx)) dieEl.classList.add('held');
    if ((animate && !state.held.at(idx) && !isPhys) || idx === wobbleIdx) dieEl.classList.add('die-wobble');

    if (hasPreview) {
      if (state.previewIndices.includes(idx)) dieEl.classList.add('combo-preview');
    } else if (state.highlightedIndices.includes(idx)) {
      dieEl.classList.add('combo-highlight');
    }

    const pips = PIP_MAP[value] || Array.of();
    for (let c = 0; c < 9; c++) {
      const span = document.createElement('span');
      if (pips.includes(c)) span.className = 'pip';
      dieEl.appendChild(span);
    }

    dieEl.addEventListener('click', () => toggleHold(idx));
    slot.appendChild(dieEl);

    if (isPhys) {
      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'scroll-arrow';
      downBtn.textContent = '▼';
      downBtn.disabled = !state.hasRolledThisTurn || state.held.at(idx);
      downBtn.addEventListener('click', () => shiftDieValue(idx, -1));
      slot.appendChild(downBtn);
    }
    container.appendChild(slot);
  });
}

function applyColumnWidths(table) {
  if (!table) return;
  const count = state.players.length;
  const isMobile = window.innerWidth <= 820;

  table.style.tableLayout = 'fixed';
  table.style.width = '100%';

  let colgroup = table.querySelector('colgroup');
  if (!colgroup) {
    colgroup = document.createElement('colgroup');
    table.prepend(colgroup);
  }

  const targetCols = count + 1;
  while (colgroup.children.length < targetCols) colgroup.appendChild(document.createElement('col'));
  while (colgroup.children.length > targetCols) colgroup.lastElementChild.remove();
  const nextWidths = Array.of();
  if (count <= 1) {
    nextWidths.push(isMobile ? 60 : 54);
    if (count === 1) nextWidths.push(isMobile ? 40 : 46);
  } else {
    const labelW = isMobile
      ? (count === 2 ? 40 : count === 3 ? 34 : count <= 5 ? 28 : 24)
      : (count <= 3 ? 34 : count <= 5 ? 26 : 21);
    const rem = 100 - labelW;
    const needExpand = isMobile || count >= 5;

    if (!needExpand) {
      const equalShare = rem / count;
      nextWidths.push(labelW);
      for (let i = 0; i < count; i++) nextWidths.push(equalShare);
    } else {
      const activeIdx = state.currentPlayerIndex;
      const minActive = isMobile ? (count >= 6 ? 26 : 30) : 19;
      const activeShare = Math.min(rem * 0.54, Math.max(rem / count + 9, minActive));
      const otherShare = (rem - activeShare) / (count - 1);
      nextWidths.push(labelW);
      for (let i = 0; i < count; i++) {
        nextWidths.push(i === activeIdx ? activeShare : otherShare);
      }
    }
  }

  if (colAnimRaf) cancelAnimationFrame(colAnimRaf);
  const startWidths = prevColWidths.slice();
  const canAnimate = startWidths.length === nextWidths.length &&
    startWidths.some((w, idx) => Math.abs(w - nextWidths[idx]) > 0.15);

  if (!canAnimate) {
    for (let i = 0; i < nextWidths.length; i++) {
      colgroup.children.item(i).style.width = nextWidths[i].toFixed(3) + '%';
    }
    prevColWidths = nextWidths.slice();
    return;
  }

  const duration = 380;
  const startTs = performance.now();
  function step(now) {
    const p = Math.min(1, (now - startTs) / duration);
    const ease = 1 - Math.pow(1 - p, 3);
    for (let i = 0; i < nextWidths.length; i++) {
      const cur = startWidths[i] + (nextWidths[i] - startWidths[i]) * ease;
      colgroup.children.item(i).style.width = cur.toFixed(3) + '%';
    }
    prevColWidths = nextWidths.map((w, i) => startWidths[i] + (w - startWidths[i]) * ease);
    if (p < 1) colAnimRaf = requestAnimationFrame(step);
    else colAnimRaf = 0;
  }
  colAnimRaf = requestAnimationFrame(step);
}

function getFireSizePx(total) {
  if (total < 30) return 0;
  return Math.round(Math.min(54, 20 + (total - 30) * 0.14));
}

function createTotalScoreDisplay(total, prevTotal) {
  const wrap = document.createElement('span');
  wrap.className = 'total-score-wrap';
  const isChanged = typeof prevTotal === 'number' && prevTotal !== total && total > 0;

  const numEl = document.createElement('span');
  numEl.className = 'total-score-num';
  numEl.textContent = String(isChanged ? prevTotal : total);
  wrap.appendChild(numEl);

  if (isChanged) {
    let fireEl = null;
    const firePx = getFireSizePx(total);
    if (firePx > 0) {
      fireEl = document.createElement('span');
      fireEl.className = 'score-fire-bg';
      fireEl.textContent = '🔥';
      fireEl.style.fontSize = firePx + 'px';
      wrap.prepend(fireEl);
    }

    const startVal = prevTotal;
    const diff = total - startVal;
    const countDuration = Math.min(950, Math.max(420, Math.abs(diff) * 18));
    const startTs = performance.now();

    function tickCount(now) {
      const p = Math.min(1, (now - startTs) / countDuration);
      const ease = 1 - Math.pow(1 - p, 3);
      numEl.textContent = String(Math.round(startVal + diff * ease));
      if (p < 1) requestAnimationFrame(tickCount);
      else numEl.textContent = String(total);
    }
    requestAnimationFrame(tickCount);

    const ratio = Math.min(1, total / 300);
    const scale = (1.1 + ratio * 0.36).toFixed(2);
    const wobble = (3.0 + ratio * 5.0).toFixed(1) + 'deg';
    const tier = total >= 250 ? 4 : (total >= 180 ? 3 : (total >= 100 ? 2 : 1));
    wrap.style.setProperty('--score-scale', scale);
    wrap.style.setProperty('--score-wobble', wobble);
    wrap.classList.add('is-counting', 'score-tier-' + tier);

    setTimeout(() => {
      wrap.classList.remove('is-counting', 'score-tier-1', 'score-tier-2', 'score-tier-3', 'score-tier-4');
      if (fireEl) {
        fireEl.classList.add('fading-out');
        setTimeout(() => fireEl.remove(), 420);
      }
    }, 5000);
  }
  return wrap;
}

function createRow(cellsData, rowClass = '') {
  const tr = document.createElement('tr');
  if (rowClass) tr.className = rowClass;
  cellsData.forEach(cell => {
    const el = document.createElement(cell.tag || 'td');
    if (cell.colorHex) {
      if (cell.fxHtml) el.insertAdjacentHTML('beforeend', cell.fxHtml);
      const dot = document.createElement('span');
      dot.className = 'player-color-dot';
      dot.style.backgroundColor = cell.isOffline ? '#64748B' : cell.colorHex;
      dot.style.position = 'relative';
      dot.style.zIndex = '2';
      el.appendChild(dot);

      const nameSpan = document.createElement('span');
      const canOpen = isPlayerProfileClickable(cell.playerObj);
      if (canOpen) nameSpan.className = 'clickable-player-name';
      nameSpan.style.position = 'relative';
      nameSpan.style.zIndex = '2';
      nameSpan.textContent = cell.text;
      if (canOpen && typeof openPlayerProfileModal === 'function') {
        nameSpan.addEventListener('click', (e) => {
          e.stopPropagation();
          openPlayerProfileModal(cell.playerObj);
        });
      }
      el.appendChild(nameSpan);

      if (cell.emojiHtml) {
        const em = document.createElement('span');
        em.className = 'nick-status-emoji' + (cell.emSpec ? (' special-em-' + cell.emSpec) : '');
        em.style.position = 'relative';
        em.style.zIndex = '2';
        em.innerHTML = ' ' + cell.emojiHtml;
        el.appendChild(em);
      }

      if (cell.isOffline) {
        const tag = document.createElement('span');
        tag.className = 'offline-tag';
        tag.style.position = 'relative';
        tag.style.zIndex = '2';
        tag.textContent = 'офлайн';
        el.appendChild(tag);
      }
    } else if (cell.hasCross) {
      const valSpan = document.createElement('span');
      valSpan.className = 'score-val';
      valSpan.textContent = cell.text;
      el.appendChild(valSpan);
    } else {
      el.textContent = cell.text;
    }
    if (cell.className) el.className = cell.className;
    if (cell.colSpan) el.colSpan = cell.colSpan;

    if (cell.catId) {
      el.addEventListener('click', () => selectCategory(cell.catId));
      if (window.matchMedia('(hover: hover)').matches) {
        el.addEventListener('mouseenter', () => {
          const pts = calculateScore(cell.catId, state.dice);
          state.previewIndices = pts > 0 ? getComboIndices(cell.catId, state.dice) : Array.of();
          renderDice(false);
        });
        el.addEventListener('mouseleave', () => {
          state.previewIndices = Array.of();
          renderDice(false);
        });
      }
    }
    tr.appendChild(el);
  });
  return tr;
}

function buildCategoryRow(cat) {
  const isRedTarget = typeof isChaosGame === 'function' && isChaosGame() && state.chaosRedCell === cat.id;
  const labelText = isRedTarget ? ('🟥 ' + cat.name + ' (x1.5)') : cat.name;
  const labelCls = 'col-combo' + (isRedTarget ? ' chaos-red-label' : '');
  const cells = Array.of({ text: labelText, className: labelCls });

  const activeP = state.players.at(state.currentPlayerIndex);
  const jokerAllowed = (state.hasRolledThisTurn && typeof getJokerAllowedCategories === 'function')
    ? getJokerAllowedCategories(activeP, state.dice)
    : null;

  state.players.forEach((player, pIdx) => {
    const isActivePlayer = pIdx === state.currentPlayerIndex;
    const isOffline = state.mode === 'online' && player.peerId && state.onlineIds && !state.onlineIds.has(player.peerId);
    const burned = Array.isArray(player.burnedCats) ? player.burnedCats : Array.of();
    const isBurned = burned.includes(cat.id);

    const val = player.scores ? player.scores[cat.id] : undefined;
    const isFilled = typeof val === 'number';
    const isZero = isFilled && val === 0;
    const cellKey = pIdx + '_' + cat.id;
    const isFresh = state.lastScoredCell === cellKey;
    const isLastMove = state.lastMoveCell === cellKey;
    const inBurnPause = Boolean(state.chaosBurnPauseUntil && Date.now() < state.chaosBurnPauseUntil);
    const blockedByJoker = Boolean(isActivePlayer && jokerAllowed && !jokerAllowed.includes(cat.id));

    let display = '—', cls = 'score-cell';
    if (isActivePlayer && !isOffline) cls += ' active-col-cell';
    if (isOffline) cls += ' offline-col-cell';
    let catIdToBind = null;

    if (isBurned) {
      display = '🔥';
      cls += ' burned-cell';
    } else if (isFilled) {
      display = isZero ? '✕' : String(val);
      cls += ' filled';
      if (isZero) cls += ' zero-filled';
      if (isFresh) cls += ' score-pop fresh-hatch';
      if (isLastMove) cls += ' last-move-cell';
    } else if (isActivePlayer && state.hasRolledThisTurn && !isOffline && !inBurnPause && !blockedByJoker) {
      if (typeof isMyTurn === 'function' && isMyTurn()) {
        const pot = calculateScore(cat.id, state.dice);
        display = state.showHints ? String(pot) : '•';
        if (state.showHints) cls += pot > 0 ? ' available' : ' zero-option';
        if (isRedTarget) cls += ' chaos-red-cell';
        catIdToBind = cat.id;
      } else {
        display = '…';
      }
    } else if (isRedTarget && isActivePlayer && !isFilled) {
      cls += ' chaos-red-cell';
    }
    cells.push({ text: display, className: cls, catId: catIdToBind, hasCross: isZero });
  });
  return createRow(cells);
}

function buildPlayersVisualSignature() {
  return state.players.map((p, idx) => {
    const isOffline = state.mode === 'online' && p.peerId && state.onlineIds && !state.onlineIds.has(p.peerId);
    const eq = p.equipped || {};
    const cHex = (p.color && p.color.hex) ? p.color.hex : '';
    return Array.of(idx, p.name, p.peerId || '', cHex, isOffline ? 1 : 0, eq.nickEffect || '', eq.fxVariant || '', eq.nickEmoji || '', eq.emVariant || '').join(':');
  }).join('|');
}

function renderScoreTable() {
  const table = document.getElementById('score-table');
  const thead = document.getElementById('score-thead');
  const tbody = document.getElementById('score-tbody');
  if (!table || !thead || !tbody) return;

  applyColumnWidths(table);
  const sig = buildPlayersVisualSignature();

  if (sig !== cachedTheadSig || !thead.children.length) {
    cachedTheadSig = sig;
    thead.innerHTML = '';
    const headCells = Array.of({ tag: 'th', text: 'КОМБИНАЦИЯ', className: 'col-combo' });
    state.players.forEach((p, idx) => {
      const isActive = idx === state.currentPlayerIndex;
      const isOffline = state.mode === 'online' && p.peerId && state.onlineIds && !state.onlineIds.has(p.peerId);
      const cHex = (p.color && p.color.hex) ? p.color.hex : '#3B82F6';
      const vis = resolveEquippedVisuals(p);
      let cls = isActive ? 'active-col ' : '';
      if (vis.nickEffect && vis.nickEffect !== 'default') cls += 'nick-fx-' + vis.nickEffect + ' ';
      if (vis.fxSpec) cls += 'special-' + vis.fxSpec + ' ';
      if (isOffline) cls += 'offline-col ';
      headCells.push({
        tag: 'th', text: p.name, playerObj: p, colorHex: cHex, fxHtml: vis.fxHtml,
        emojiHtml: vis.emojiHtml, emSpec: vis.emSpec, isOffline, className: cls.trim()
      });
    });
    thead.appendChild(createRow(headCells));
  } else {
    const ths = thead.querySelectorAll('th');
    state.players.forEach((p, idx) => {
      const th = ths[idx + 1];
      if (th) th.classList.toggle('active-col', idx === state.currentPlayerIndex);
    });
  }

  tbody.innerHTML = '';

  const totals = state.players.map(p => getPlayerTotals(p));
  const colsCount = state.players.length + 1;

  tbody.appendChild(createRow(Array.of({ text: 'Верхняя секция (бонус +35 от 63 очков)', colSpan: colsCount }), 'section-row'));
  CATEGORIES.filter(c => c.section === 'upper').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));
  tbody.appendChild(createRow(Array.of({ text: 'Промежуточный итог', className: 'col-combo' }, ...totals.map(t => ({ text: t.upperSum + ' / 63' }))), 'subtotal-row'));
  tbody.appendChild(createRow(Array.of({ text: 'Бонус (+35)', className: 'col-combo' }, ...totals.map(t => ({ text: t.bonus > 0 ? '+35' : '0' }))), 'subtotal-row'));

  tbody.appendChild(createRow(Array.of({ text: 'Нижняя секция (комбинации)', colSpan: colsCount }), 'section-row'));
  CATEGORIES.filter(c => c.section === 'lower').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));
  tbody.appendChild(createRow(Array.of({ text: 'Бонус за повторную Яхту', className: 'col-combo' }, ...totals.map(t => ({ text: t.yahtzeeBonus > 0 ? '+' + t.yahtzeeBonus : '0' }))), 'subtotal-row'));

  const totalTr = document.createElement('tr');
  totalTr.className = 'total-row';
  const leadTd = document.createElement('td');
  leadTd.className = 'col-combo';
  leadTd.textContent = 'ОБЩИЙ СЧЁТ';
  totalTr.appendChild(leadTd);

  totals.forEach((t, idx) => {
    const td = document.createElement('td');
    const prev = state.prevTotals[idx];
    const isChanged = typeof prev === 'number' && prev !== t.grandTotal;
    if (isChanged) td.classList.add('is-scoring');
    td.appendChild(createTotalScoreDisplay(t.grandTotal, prev));
    totalTr.appendChild(td);
  });
  tbody.appendChild(totalTr);

  renderMobileBottomDock(totals, sig);
  totals.forEach((t, idx) => { state.prevTotals[idx] = t.grandTotal; });
  state.lastScoredCell = '';
}

function renderMobileBottomDock(totals, sig) {
  const dock = document.getElementById('mobile-bottom-dock');
  if (!dock) return;

  if (sig !== cachedDockSig || !dock.querySelector('.dock-players')) {
    cachedDockSig = sig;
    dock.innerHTML = '';

    const lead = document.createElement('div');
    lead.className = 'dock-lead';
    lead.innerHTML = '<span>ИГРОКИ</span><span>ОБЩИЙ</span>';
    dock.appendChild(lead);

    const playersWrap = document.createElement('div');
    playersWrap.className = 'dock-players';

    state.players.forEach((p, idx) => {
      const isOffline = state.mode === 'online' && p.peerId && state.onlineIds && !state.onlineIds.has(p.peerId);
      const col = document.createElement('div');
      col.className = 'dock-player-col' + (isOffline ? ' offline-col' : '');
      col.style.position = 'relative';
      col.style.overflow = 'hidden';

      const vis = resolveEquippedVisuals(p);
      if (vis.fxHtml) col.insertAdjacentHTML('beforeend', vis.fxHtml);

      const nameRow = document.createElement('div');
      const canOpen = isPlayerProfileClickable(p);
      nameRow.className = 'dock-player-name' + (canOpen ? ' clickable-player-name' : '');
      nameRow.style.position = 'relative';
      nameRow.style.zIndex = '2';

      const dot = document.createElement('span');
      dot.className = 'player-color-dot';
      dot.style.backgroundColor = isOffline ? '#64748B' : ((p.color && p.color.hex) ? p.color.hex : '#3B82F6');

      const txt = document.createElement('span');
      txt.textContent = p.name;

      nameRow.append(dot, txt);
      if (canOpen && typeof openPlayerProfileModal === 'function') {
        nameRow.addEventListener('click', (e) => { e.stopPropagation(); openPlayerProfileModal(p); });
      }
      if (vis.emojiHtml) {
        const em = document.createElement('span');
        em.className = 'nick-status-emoji' + (vis.emSpec ? (' special-em-' + vis.emSpec) : '');
        em.innerHTML = ' ' + vis.emojiHtml;
        nameRow.appendChild(em);
      }

      const scoreRow = document.createElement('div');
      scoreRow.className = 'dock-player-score';
      scoreRow.style.position = 'relative';
      scoreRow.style.zIndex = '2';

      col.append(nameRow, scoreRow);
      playersWrap.appendChild(col);
    });
    dock.appendChild(playersWrap);
  }

  const cols = dock.querySelectorAll('.dock-player-col');
  state.players.forEach((p, idx) => {
    const col = cols[idx];
    if (!col) return;
    col.classList.toggle('active', idx === state.currentPlayerIndex);
    const scoreRow = col.querySelector('.dock-player-score');
    if (!scoreRow) return;
    const curTotal = totals.at(idx) ? totals.at(idx).grandTotal : 0;
    const prev = state.prevTotals[idx];
    const isChanged = typeof prev === 'number' && prev !== curTotal;
    if (isChanged || scoreRow.children.length === 0) {
      if (isChanged) { col.style.overflow = 'visible'; col.classList.add('is-scoring'); }
      scoreRow.innerHTML = '';
      scoreRow.appendChild(createTotalScoreDisplay(curTotal, prev));
    }
  });
}

function updateRollControls() {
  const activePlayer = state.players.at(state.currentPlayerIndex);
  const nameEl = document.getElementById('current-player-name');
  if (nameEl && activePlayer) {
    nameEl.textContent = activePlayer.name;
    nameEl.style.color = (activePlayer.color && activePlayer.color.hex) ? activePlayer.color.hex : '';
  }

  const maxRounds = typeof getChaosMaxRounds === 'function' ? getChaosMaxRounds() : 13;
  const roundEl = document.getElementById('current-round');
  if (roundEl) roundEl.textContent = String(Math.min(maxRounds, state.round));
  const maxRoundEl = document.getElementById('max-round-label');
  if (maxRoundEl) maxRoundEl.textContent = String(maxRounds);

  const rollBtn = document.getElementById('btn-roll');
  const rollText = document.getElementById('roll-status-badge');
  const myTurn = typeof isMyTurn === 'function' ? isMyTurn() : true;
  const isPhys = state.mode === 'physical';
  const inBurnPause = Boolean(state.chaosBurnPauseUntil && Date.now() < state.chaosBurnPauseUntil);
  const canRoll = myTurn && !isPhys && !inBurnPause && state.rollsLeft > 0 && state.round <= maxRounds;

  if (rollBtn) {
    rollBtn.disabled = !canRoll;
    rollBtn.classList.toggle('can-roll', canRoll);
  }
  if (rollText) {
    const used = 3 - state.rollsLeft;
    if (inBurnPause) rollText.textContent = '🔥 СГОРАНИЕ ЯЧЕЕК...';
    else if (isPhys) rollText.textContent = 'РЕЖИМ ЖИВЫХ КОСТЕЙ';
    else if (!myTurn) rollText.textContent = 'ХОД СОПЕРНИКА...';
    else if (state.rollsLeft > 0) rollText.textContent = 'БРОСОК ' + used + ' ИЗ 3 • НАЖМИ';
    else rollText.textContent = 'ВЫБЕРИ СТРОКУ В ТАБЛИЦЕ';
  }

  const hintEl = document.getElementById('dice-hint');
  if (hintEl) {
    if (!myTurn) hintEl.textContent = 'Ожидайте хода соперника';
    else if (!state.hasRolledThisTurn) hintEl.textContent = isPhys ? 'Бросьте настоящие кости и выставьте их грани' : 'Нажмите на плашку броска выше';
    else if (isPhys) hintEl.textContent = 'Выставьте грани кубиков стрелками или колёсиком и выберите строку';
    else if (typeof hasChaosEvent === 'function' && hasChaosEvent('no_hold')) hintEl.textContent = '🚫 Ивент «Нет холда» — фиксировать кости нельзя!';
    else if (state.rollsLeft > 0) hintEl.textContent = 'Нажмите на нужные кубики для ХОЛДа или запишите очки';
    else hintEl.textContent = 'Броски закончились — выберите комбинацию в таблице';
  }
}

function renderAll(animate = false) {
  updateRollControls();
  renderDice(animate);
  renderScoreTable();
  if (typeof renderChaosHudAndTimers === 'function') renderChaosHudAndTimers();
}

