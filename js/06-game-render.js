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
      container.style.height = '196px';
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

    const pips = PIP_MAP[value] || [];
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

  if (!isMobile && count > 5) {
    table.style.tableLayout = 'fixed';
    table.style.width = (230 + count * 124) + 'px';
  } else {
    table.style.tableLayout = '';
    table.style.width = '';
  }

  let colgroup = table.querySelector('colgroup');
  if (!colgroup) {
    colgroup = document.createElement('colgroup');
    table.prepend(colgroup);
  }

  const targetCols = count + 1;
  while (colgroup.children.length < targetCols) colgroup.appendChild(document.createElement('col'));
  while (colgroup.children.length > targetCols) colgroup.lastElementChild.remove();

  if (!isMobile && count > 5) {
    colgroup.children.item(0).style.width = '230px';
    for (let i = 0; i < count; i++) {
      colgroup.children.item(i + 1).style.width = '124px';
    }
    return;
  }

  if (count <= 1) {
    colgroup.children.item(0).style.width = isMobile ? '62%' : '56%';
    if (count === 1) colgroup.children.item(1).style.width = isMobile ? '38%' : '44%';
    return;
  }

  const labelW = isMobile ? (count === 2 ? 42 : (count === 3 ? 35 : 30)) : (count <= 3 ? 34 : 26);
  const rem = 100 - labelW;
  const activeIdx = state.currentPlayerIndex;
  const activeShare = Math.min(rem * 0.56, Math.max(rem / count + (isMobile ? 9 : 7), isMobile ? 22 : 18));
  const otherShare = (rem - activeShare) / (count - 1);

  colgroup.children.item(0).style.width = labelW + '%';
  for (let i = 0; i < count; i++) {
    colgroup.children.item(i + 1).style.width = (i === activeIdx ? activeShare : otherShare) + '%';
  }
}

function getFireSizePx(total) {
  if (total < 150) return 0;
  return Math.round(Math.min(72, 24 + (total - 150) * 0.24));
}

function createTotalScoreDisplay(total, isChanged) {
  const wrap = document.createElement('span');
  wrap.className = 'total-score-wrap';

  const firePx = getFireSizePx(total);
  let fireEl = null;
  if (firePx > 0) {
    fireEl = document.createElement('span');
    fireEl.className = 'score-fire-bg';
    fireEl.textContent = '🔥';
    fireEl.style.fontSize = firePx + 'px';
    wrap.appendChild(fireEl);
  }

  const numEl = document.createElement('span');
  numEl.className = 'total-score-num';
  numEl.textContent = String(total);
  wrap.appendChild(numEl);

  if (isChanged && total > 0) {
    const ratio = Math.min(1, total / 300);
    const scale = (1.12 + ratio * 0.58).toFixed(2);
    const wobble = (3.5 + ratio * 7.5).toFixed(1) + 'deg';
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
          state.previewIndices = pts > 0 ? getComboIndices(cell.catId, state.dice) : [];
          renderDice(false);
        });
        el.addEventListener('mouseleave', () => {
          state.previewIndices = [];
          renderDice(false);
        });
      }
    }
    tr.appendChild(el);
  });
  return tr;
}
function buildCategoryRow(cat, totals) {
  const cells = Array.of({ text: cat.name, className: 'col-combo' });
  state.players.forEach((player, pIdx) => {
    const isActivePlayer = pIdx === state.currentPlayerIndex;
    const isOffline = state.mode === 'online' && player.peerId && state.onlineIds && !state.onlineIds.has(player.peerId);
    const val = player.scores ? player.scores[cat.id] : undefined;
    const isFilled = typeof val === 'number';
    const isZero = isFilled && val === 0;
    const cellKey = pIdx + '_' + cat.id;
    const isFresh = state.lastScoredCell === cellKey;

    let display = '—', cls = 'score-cell';
    if (isActivePlayer && !isOffline) cls += ' active-col-cell';
    if (isOffline) cls += ' offline-col-cell';
    let catIdToBind = null;

    if (isFilled) {
      display = isZero ? '✕' : String(val);
      cls += ' filled';
      if (isZero) cls += ' zero-filled';
      if (isFresh) cls += ' score-pop fresh-hatch';
    } else if (isActivePlayer && state.hasRolledThisTurn && !isOffline) {
      if (typeof isMyTurn === 'function' && isMyTurn()) {
        const pot = calculateScore(cat.id, state.dice);
        display = String(pot);
        cls += pot > 0 ? ' available' : ' zero-option';
        catIdToBind = cat.id;
      } else {
        display = '…';
      }
    }
    cells.push({ text: display, className: cls, catId: catIdToBind, hasCross: isZero });
  });
  return createRow(cells);
}

function renderScoreTable() {
  const table = document.getElementById('score-table');
  const thead = document.getElementById('score-thead');
  const tbody = document.getElementById('score-tbody');
  if (!table || !thead || !tbody) return;

  const wrapper = table.closest('.table-wrapper');
  if (wrapper) wrapper.classList.toggle('no-hscroll', state.players.length <= 5);
  applyColumnWidths(table);
  thead.innerHTML = '';
  tbody.innerHTML = '';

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
      tag: 'th',
      text: p.name,
      playerObj: p,
      colorHex: cHex,
      fxHtml: vis.fxHtml,
      emojiHtml: vis.emojiHtml,
      emSpec: vis.emSpec,
      isOffline,
      className: cls.trim()
    });
  });
  thead.appendChild(createRow(headCells));

  const totals = state.players.map(p => getPlayerTotals(p));
  const colsCount = state.players.length + 1;

  tbody.appendChild(createRow(Array.of({ text: 'Верхняя секция (бонус +35 от 63 очков)', colSpan: colsCount }), 'section-row'));
  CATEGORIES.filter(c => c.section === 'upper').forEach(cat => tbody.appendChild(buildCategoryRow(cat, totals)));
  tbody.appendChild(createRow(Array.of({ text: 'Промежуточный итог', className: 'col-combo' }, ...totals.map(t => ({ text: t.upperSum + ' / 63' }))), 'subtotal-row'));
  tbody.appendChild(createRow(Array.of({ text: 'Бонус (+35)', className: 'col-combo' }, ...totals.map(t => ({ text: t.bonus > 0 ? '+35' : '0' }))), 'subtotal-row'));

  tbody.appendChild(createRow(Array.of({ text: 'Нижняя секция (комбинации)', colSpan: colsCount }), 'section-row'));
  CATEGORIES.filter(c => c.section === 'lower').forEach(cat => tbody.appendChild(buildCategoryRow(cat, totals)));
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
    td.appendChild(createTotalScoreDisplay(t.grandTotal, isChanged));
    totalTr.appendChild(td);
  });
  tbody.appendChild(totalTr);

  renderMobileBottomDock(totals);
  totals.forEach((t, idx) => { state.prevTotals[idx] = t.grandTotal; });
  state.lastScoredCell = '';
}

function renderMobileBottomDock(totals) {
  const dock = document.getElementById('mobile-bottom-dock');
  if (!dock) return;
  dock.innerHTML = '';

  const lead = document.createElement('div');
  lead.className = 'dock-lead';
  lead.innerHTML = '<span>ИГРОКИ</span><span>ОБЩИЙ</span>';
  dock.appendChild(lead);

  const playersWrap = document.createElement('div');
  playersWrap.className = 'dock-players';

  state.players.forEach((p, idx) => {
    const isActive = idx === state.currentPlayerIndex;
    const isOffline = state.mode === 'online' && p.peerId && state.onlineIds && !state.onlineIds.has(p.peerId);
    const col = document.createElement('div');
    col.className = 'dock-player-col' + (isActive ? ' active' : '') + (isOffline ? ' offline-col' : '');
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
      nameRow.addEventListener('click', (e) => {
        e.stopPropagation();
        openPlayerProfileModal(p);
      });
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
    const curTotal = totals.at(idx) ? totals.at(idx).grandTotal : 0;
    const prev = state.prevTotals[idx];
    const isChanged = typeof prev === 'number' && prev !== curTotal;
    if (isChanged) {
      col.style.overflow = 'visible';
      col.classList.add('is-scoring');
    }
    scoreRow.appendChild(createTotalScoreDisplay(curTotal, isChanged));

    col.append(nameRow, scoreRow);
    playersWrap.appendChild(col);
  });

  dock.appendChild(playersWrap);
}
function renderAll(animate = false) {
  const activePlayer = state.players.at(state.currentPlayerIndex);
  const nameEl = document.getElementById('current-player-name');
  if (nameEl && activePlayer) {
    nameEl.textContent = activePlayer.name;
    nameEl.style.color = (activePlayer.color && activePlayer.color.hex) ? activePlayer.color.hex : '';
  }

  const roundEl = document.getElementById('round-indicator');
  if (roundEl) roundEl.textContent = 'РАУНД ' + Math.min(13, state.round) + ' / 13';

  const rollBtn = document.getElementById('btn-roll');
  const rollText = document.getElementById('roll-btn-text');
  const myTurn = typeof isMyTurn === 'function' ? isMyTurn() : true;
  const canRoll = myTurn && state.rollsLeft > 0 && state.round <= 13;

  if (rollBtn) {
    rollBtn.disabled = !canRoll;
    rollBtn.classList.toggle('can-roll', canRoll);
  }
  if (rollText) {
    const used = 3 - state.rollsLeft;
    rollText.textContent = !myTurn
      ? 'ХОД СОПЕРНИКА...'
      : (state.rollsLeft > 0 ? ('БРОСОК ' + used + ' ИЗ 3 • НАЖМИ') : 'ВЫБЕРИ СТРОКУ В ТАБЛИЦЕ');
  }

  const hintEl = document.getElementById('dice-hint');
  if (hintEl) {
    if (!myTurn) hintEl.textContent = 'Ожидайте хода соперника';
    else if (!state.hasRolledThisTurn) hintEl.textContent = 'Нажмите на плашку броска ниже';
    else if (state.mode === 'physical') hintEl.textContent = 'Выставьте грани кубиков стрелками или колёсиком и выберите строку';
    else if (state.rollsLeft > 0) hintEl.textContent = 'Нажмите на нужные кубики для ХОЛДа или запишите очки';
    else hintEl.textContent = 'Броски закончились — выберите комбинацию в таблице';
  }

  renderDice(animate);
  renderScoreTable();
}
function updateRollControls() {
  const activePlayer = state.players.at(state.currentPlayerIndex);
  const nameEl = document.getElementById('current-player-name');
  if (nameEl && activePlayer) {
    nameEl.textContent = activePlayer.name;
    nameEl.style.color = (activePlayer.color && activePlayer.color.hex) ? activePlayer.color.hex : '';
  }

  const roundEl = document.getElementById('round-indicator');
  if (roundEl) roundEl.textContent = 'РАУНД ' + Math.min(13, state.round) + ' / 13';

  const rollBtn = document.getElementById('btn-roll');
  const rollText = document.getElementById('roll-btn-text');
  const myTurn = typeof isMyTurn === 'function' ? isMyTurn() : true;
  const isPhys = state.mode === 'physical';
  const canRoll = myTurn && !isPhys && state.rollsLeft > 0 && state.round <= 13;

  if (rollBtn) {
    rollBtn.disabled = !canRoll;
    rollBtn.classList.toggle('can-roll', canRoll);
  }
  if (rollText) {
    const used = 3 - state.rollsLeft;
    if (isPhys) {
      rollText.textContent = 'РЕЖИМ ЖИВЫХ КОСТЕЙ';
    } else if (!myTurn) {
      rollText.textContent = 'ХОД СОПЕРНИКА...';
    } else if (state.rollsLeft > 0) {
      rollText.textContent = 'БРОСОК ' + used + ' ИЗ 3 • НАЖМИ';
    } else {
      rollText.textContent = 'ВЫБЕРИ СТРОКУ В ТАБЛИЦЕ';
    }
  }

  const hintEl = document.getElementById('dice-hint');
  if (hintEl) {
    if (!myTurn) hintEl.textContent = 'Ожидайте хода соперника';
    else if (!state.hasRolledThisTurn) hintEl.textContent = isPhys ? 'Бросьте настоящие кости и выставьте их грани' : 'Нажмите на плашку броска ниже';
    else if (isPhys) hintEl.textContent = 'Выставьте грани кубиков стрелками или колёсиком и выберите строку';
    else if (state.rollsLeft > 0) hintEl.textContent = 'Нажмите на нужные кубики для ХОЛДа или запишите очки';
    else hintEl.textContent = 'Броски закончились — выберите комбинацию в таблице';
  }
}
