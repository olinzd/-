function resolveEquippedVisuals(player) {
  const eq = (player && player.equipped) ? player.equipped : {};
  const dParts = (eq.diceSkin || 'classic').split('__');
  const diceSkin = dParts[0];
  const diceSpec = dParts[1] === 'special' ? (eq.diceVariant || 'gold') : '';

  const fParts = (eq.nickEffect || eq.nickBg || 'default').split('__');
  const nickEffect = fParts[0];
  const fxSpec = fParts[1] === 'special' ? (eq.fxVariant || 'gold') : '';

  const eParts = (eq.nickEmoji || '').split('__');
  const emBaseId = eParts[0];
  const emSpec = eParts[1] === 'special' ? (eq.emVariant || 'gold') : '';

  const emojiHtml = (emBaseId && typeof getStatusIconHtml === 'function') ? getStatusIconHtml(emBaseId) : '';
  const fxHtml = (nickEffect && nickEffect !== 'default' && typeof buildNickEffectLayerHtml === 'function')
    ? buildNickEffectLayerHtml(nickEffect, fxSpec, 7)
    : '';

  return { diceSkin, diceSpec, nickEffect, fxSpec, fxHtml, emojiHtml, emSpec };
}
// гитхаб ну плиз деплойни, я случайно поторопился //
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

  const activePlayer = state.players[state.currentPlayerIndex];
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
      upBtn.disabled = !state.hasRolledThisTurn || state.held[idx];
      upBtn.addEventListener('click', () => shiftDieValue(idx, 1));
      slot.appendChild(upBtn);

      slot.addEventListener('wheel', (e) => {
        if (!state.hasRolledThisTurn || state.held[idx]) return;
        e.preventDefault();
        shiftDieValue(idx, e.deltaY < 0 ? 1 : -1);
      }, { passive: false });
    }

    const dieEl = document.createElement('div');
    dieEl.className = 'die';
    if (vis.diceSkin === 'dice_puzzle') dieEl.dataset.face = String(value);
    if (!state.hasRolledThisTurn) dieEl.classList.add('unrolled');
    if (state.held[idx]) dieEl.classList.add('held');
    if ((animate && !state.held[idx] && !isPhys) || idx === wobbleIdx) dieEl.classList.add('die-wobble');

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
      downBtn.disabled = !state.hasRolledThisTurn || state.held[idx];
      downBtn.addEventListener('click', () => shiftDieValue(idx, -1));
      slot.appendChild(downBtn);
    }
    container.appendChild(slot);
  });
}

function updateRollControls() {
  const p = state.players[state.currentPlayerIndex];
  if (!p) return;
  const isPhys = state.mode === 'physical';
  const isOnline = state.mode === 'online';
  const myTurn = isMyTurn();
  const unheldCount = state.held.filter(h => !h).length;
  const rollNum = 3 - state.rollsLeft;

  const isPlayerOffline = isOnline && p.peerId && state.onlineIds.size > 0 && !state.onlineIds.has(p.peerId);
  const vis = resolveEquippedVisuals(p);
  const nameEl = document.getElementById('current-player-name');
  nameEl.innerHTML = '';
  nameEl.appendChild(document.createTextNode(isPlayerOffline ? (p.name + ' (свернул)') : p.name));
  if (vis.emojiHtml) {
    const emSpan = document.createElement('span');
    emSpan.className = 'nick-status-emoji' + (vis.emSpec ? (' special-em-' + vis.emSpec) : '');
    emSpan.innerHTML = ' ' + vis.emojiHtml;
    nameEl.appendChild(emSpan);
  }
  document.getElementById('current-round').textContent = Math.min(state.round, 13);

  const btnRoll = document.getElementById('btn-roll');
  const badge = document.getElementById('roll-status-badge');
  const canRoll = myTurn && state.rollsLeft > 0 && !(isPhys && unheldCount === 0);

  btnRoll.disabled = !canRoll;
  btnRoll.classList.toggle('can-roll', canRoll);

  const dicePanel = document.querySelector('.dice-panel');
  const highlightMyTurn = isOnline && myTurn && state.round <= 13;
  if (dicePanel) {
    dicePanel.classList.toggle('my-turn-active', highlightMyTurn);
    if (highlightMyTurn && !net.lastWasMyTurn) {
      dicePanel.classList.remove('my-turn-flash');
      void dicePanel.offsetWidth;
      dicePanel.classList.add('my-turn-flash');
      if (typeof sound !== 'undefined' && sound.myTurn) sound.myTurn();
    }
  }
  net.lastWasMyTurn = highlightMyTurn;

  const reactToggle = document.getElementById('btn-reactions-toggle');
  const reactPopover = document.getElementById('reactions-popover');
  if (reactToggle) reactToggle.classList.toggle('hidden', !isOnline);
  if (!isOnline && reactPopover) reactPopover.classList.add('hidden');

  const hint = document.getElementById('dice-hint');
  if (isOnline && !myTurn) {
    badge.textContent = isPlayerOffline ? (p.name.toUpperCase() + ' СВЕРНУЛ ИГРУ...') : ('ХОДИТ ' + p.name.toUpperCase() + '...');
    hint.textContent = isPlayerOffline ? 'Ждём возврата игрока (тайм-аут 45 сек)' : 'Наблюдайте за бросками соперника';
  } else if (!isPhys) {
    badge.textContent = canRoll ? 'БРОСОК ' + rollNum + ' ИЗ 3 • НАЖМИ' : 'БРОСОК 3 ИЗ 3 • ВЫБЕРИ ОЧКИ';
    if (!state.hasRolledThisTurn) hint.textContent = p.name + ', нажмите на кнопку броска ниже';
    else if (state.rollsLeft > 0) hint.textContent = 'Кликните по кубикам для холда или выберите строчку';
    else hint.textContent = 'Броски закончились — запишите результат в таблицу';
  } else {
    if (!state.hasRolledThisTurn) {
      badge.textContent = 'БРОСОК 0 ИЗ 3 • Я БРОСИЛ';
      hint.textContent = p.name + ', бросьте 5 костей на столе и нажмите плашку';
    } else if (state.rollsLeft > 0) {
      badge.textContent = canRoll ? 'БРОСОК ' + rollNum + ' ИЗ 3 • ПЕРЕБРОСИЛ (' + unheldCount + ')' : 'ВСЕ КОСТИ В ХОЛДЕ';
      hint.textContent = unheldCount > 0 ? 'Стрелками выставьте значения. Холдите нужные и бросьте ' + unheldCount + ' кост.' : 'Все 5 костей в холде — выберите строчку в таблице';
    } else {
      badge.textContent = 'БРОСОК 3 ИЗ 3 • ЗАПИШИ ОЧКИ';
      hint.textContent = 'Выставьте финальные значения стрелками и запишите очки';
    }
  }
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
      nameSpan.className = 'clickable-player-name';
      nameSpan.style.position = 'relative';
      nameSpan.style.zIndex = '2';
      nameSpan.textContent = cell.text;
      if (cell.playerObj && typeof openPlayerProfileModal === 'function') {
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

function buildCategoryRow(cat) {
  const cells = [{ text: cat.name, className: 'col-combo' }];
  state.players.forEach((p, idx) => {
    if (!p.scores) p.scores = {};
    const val = p.scores[cat.id];
    const isColActive = idx === state.currentPlayerIndex && state.round <= 13;
    const colCls = isColActive ? ' active-col-cell' : '';
    const isActivePlayer = isColActive && isMyTurn();

    if (typeof val === 'number') {
      const cellKey = idx + ':' + cat.id;
      const isFresh = state.lastScoredCell === cellKey;
      if (isFresh) state.lastScoredCell = '';
      cells.push({ text: String(val), className: 'score-cell filled' + (isFresh ? ' fresh-hatch score-pop' : '') + colCls, hasCross: true });
    } else if (isActivePlayer && state.hasRolledThisTurn) {
      const pot = calculateScore(cat.id, state.dice);
      const label = state.showHints ? (pot > 0 ? '+' + pot : '0') : '•';
      const baseCls = (state.showHints && pot > 0) ? 'score-cell available' : 'score-cell zero-option';
      cells.push({ text: label, className: baseCls + colCls, catId: cat.id });
    } else {
      cells.push({ text: '—', className: 'score-cell' + colCls });
    }
  });
  return createRow(cells);
}

function animateScoreCounter(targetEl, item, hostColEl) {
  if (!targetEl) return;
  if (targetEl._animFrame) { cancelAnimationFrame(targetEl._animFrame); targetEl._animFrame = null; }

  const diff = Math.max(0, item.diff);
  const clamped = Math.min(140, Math.max(1, diff));
  const ratio = diff === 0 ? 0 : (clamped - 1) / 139;
  const lvl = diff === 0 ? 0 : diff >= 65 ? 4 : diff >= 30 ? 3 : diff >= 15 ? 2 : 1;
  const scaleVal = (1.16 + ratio * 0.98).toFixed(2);
  const wobbleDeg = (3.5 + ratio * 12.5).toFixed(1) + 'deg';
  const hasFire = diff >= 30;

  if (hasFire && typeof sound !== 'undefined' && sound.reaction) sound.reaction('fire');
  if (hostColEl) hostColEl.classList.add('is-scoring');

  targetEl.textContent = '';
  const wrap = document.createElement('span');
  wrap.className = 'total-score-wrap is-counting tier-' + lvl;
  wrap.style.setProperty('--score-scale', scaleVal);
  wrap.style.setProperty('--score-wobble', wobbleDeg);

  let fire = null;
  if (hasFire) {
    fire = document.createElement('span');
    fire.className = 'score-fire-bg';
    fire.style.fontSize = Math.round(22 + ratio * 16) + 'px';
    fire.textContent = '🔥';
    wrap.appendChild(fire);
  }

  const numSpan = document.createElement('span');
  numSpan.className = 'total-score-num';
  numSpan.textContent = String(item.from);
  wrap.appendChild(numSpan);
  targetEl.appendChild(wrap);

  const duration = diff === 0 ? 520 : Math.round(700 + ratio * 1100);
  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 2.4);
    numSpan.textContent = String(Math.round(item.from + (item.to - item.from) * eased));
    if (progress < 1) {
      targetEl._animFrame = requestAnimationFrame(step);
    } else {
      targetEl._animFrame = null;
      numSpan.textContent = String(item.to);
      if (fire) fire.classList.add('fading-out');
      setTimeout(() => {
        wrap.className = 'total-score-wrap';
        if (fire) fire.remove();
        if (hostColEl) hostColEl.classList.remove('is-scoring');
      }, 420);
    }
  };
  targetEl._animFrame = requestAnimationFrame(step);
}
function renderMobileBottomDock(colWidths, animQueue) {
  const dock = document.getElementById('mobile-bottom-dock');
  if (!dock) return;
  if (window.innerWidth > 820 || state.players.length === 0) { dock.innerHTML = ''; return; }

  dock.innerHTML = '';
  const lead = document.createElement('div');
  lead.className = 'dock-lead';
  lead.innerHTML = '<span class="dock-lead-top">ИГРОКИ</span><span class="dock-lead-bot">ИТОГО</span>';
  dock.appendChild(lead);

  const playersWrap = document.createElement('div');
  playersWrap.className = 'dock-players';
  const cardEls = [], colEls = [];

  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const isActive = idx === state.currentPlayerIndex && state.round <= 13;
    const isOffline = state.mode === 'online' && p.peerId && state.onlineIds.size > 0 && !state.onlineIds.has(p.peerId);
    const cHex = p.color ? p.color.hex : PLAYER_COLORS[idx % PLAYER_COLORS.length].hex;
    const vis = resolveEquippedVisuals(p);

    const col = document.createElement('div');
    col.className = 'dock-player-col nick-fx-' + vis.nickEffect + (vis.fxSpec ? (' special-' + vis.fxSpec) : '') + (isActive ? ' active' : '') + (isOffline ? ' offline' : '');
    if (colWidths[idx]) { col.style.flexBasis = colWidths[idx]; col.style.width = colWidths[idx]; }
    if (vis.fxHtml) col.insertAdjacentHTML('beforeend', vis.fxHtml);

    const nameRow = document.createElement('div');
    nameRow.className = 'dock-player-name';
    nameRow.style.position = 'relative';
    nameRow.style.zIndex = '2';

    const dot = document.createElement('span');
    dot.className = 'player-color-dot';
    dot.style.backgroundColor = isOffline ? '#64748B' : cHex;
    nameRow.appendChild(dot);
    nameRow.appendChild(document.createTextNode(p.name));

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
    scoreRow.textContent = String(t.grandTotal);

    col.append(nameRow, scoreRow);
    playersWrap.appendChild(col);
    cardEls.push(scoreRow);
    colEls.push(col);
  });

  dock.appendChild(playersWrap);
  animQueue.forEach(item => animateScoreCounter(cardEls[item.pIdx], item, colEls[item.pIdx]));
}

function renderScoreTable() {
  const table = document.getElementById('score-table');
  const wrapper = table.parentElement;
  const count = state.players.length;
  const isMobile = window.innerWidth <= 820;
  if (wrapper) wrapper.classList.toggle('no-hscroll', isMobile);

  let colgroup = table.querySelector('colgroup');
  if (!colgroup || colgroup.children.length !== count + 1) {
    table.innerHTML = '';
    colgroup = document.createElement('colgroup');
    for (let i = 0; i < count + 1; i++) colgroup.appendChild(document.createElement('col'));
    table.appendChild(colgroup);
  }

  const cols = colgroup.children;
  cols[0].style.width = isMobile ? (count >= 6 ? '76px' : (count >= 4 ? '88px' : '102px')) : '145px';
  const colWidths = [];

  if (!isMobile) {
    const pct = (100 / Math.max(1, count)).toFixed(2) + '%';
    for (let i = 0; i < count; i++) { cols[i + 1].style.width = pct; colWidths.push(pct); }
  } else {
    const activeIdx = state.round <= 13 ? state.currentPlayerIndex : 0;
    const weights = state.players.map((_, idx) => (idx === activeIdx ? 1.75 : 0.85));
    const sumW = weights.reduce((a, b) => a + b, 0);
    weights.forEach((w, i) => {
      const pct = ((w / sumW) * 100).toFixed(2) + '%';
      cols[i + 1].style.width = pct;
      colWidths.push(pct);
    });
  }

  table.querySelector('thead')?.remove();
  table.querySelector('tbody')?.remove();

  if (!isMobile) {
    const thead = document.createElement('thead');
    const headCells = [{ tag: 'th', text: 'Комбинация', className: 'col-combo' }];
    state.players.forEach((p, idx) => {
      const isActive = idx === state.currentPlayerIndex && state.round <= 13;
      const isOffline = state.mode === 'online' && p.peerId && state.onlineIds.size > 0 && !state.onlineIds.has(p.peerId);
      const cHex = p.color ? p.color.hex : PLAYER_COLORS[idx % PLAYER_COLORS.length].hex;
      const vis = resolveEquippedVisuals(p);
      const cls = 'player-col nick-fx-' + vis.nickEffect + (vis.fxSpec ? (' special-' + vis.fxSpec) : '') + ' ' + (isActive ? 'active-col' : 'inactive-col') + (isOffline ? ' offline-col' : '');
      headCells.push({ tag: 'th', text: p.name, colorHex: cHex, fxHtml: vis.fxHtml, emojiHtml: vis.emojiHtml, emSpec: vis.emSpec, isOffline, className: cls.trim() });
    });
    thead.appendChild(createRow(headCells));
    table.appendChild(thead);
  }

  const tbody = document.createElement('tbody');
  const spanAll = state.players.length + 1;

  tbody.appendChild(createRow([{ text: 'Верхняя секция (Бонус +35 от 63 очк.)', colSpan: spanAll }], 'section-row'));
  CATEGORIES.filter(c => c.section === 'upper').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const upperCells = [{ text: 'Сумма верха', className: 'col-combo' }];
  const bonusCells = [{ text: 'Бонус (+35)', className: 'col-combo' }];
  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const colCls = (idx === state.currentPlayerIndex && state.round <= 13) ? 'active-col-cell' : '';
    upperCells.push({ text: t.upperSum + ' / 63', className: colCls });
    bonusCells.push({ text: t.bonus > 0 ? '+35' : '0', className: colCls });
  });
  tbody.appendChild(createRow(upperCells, 'subtotal-row'));
  tbody.appendChild(createRow(bonusCells, 'subtotal-row'));

  tbody.appendChild(createRow([{ text: 'Нижняя секция', colSpan: spanAll }], 'section-row'));
  CATEGORIES.filter(c => c.section === 'lower').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const yBonusCells = [{ text: 'Бонус Яхта (+100)', className: 'col-combo' }];
  const grandCells = [{ text: 'ИТОГО', className: 'col-combo' }];
  const animQueue = [];
  const scoredPIdx = typeof state.lastScoredPlayerIdx === 'number' ? state.lastScoredPlayerIdx : -1;
  state.lastScoredPlayerIdx = -1;

  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const colCls = (idx === state.currentPlayerIndex && state.round <= 13) ? 'active-col-cell' : '';
    const pKey = p.peerId || ('p_' + idx);
    const oldVal = typeof state.prevTotals[pKey] === 'number' ? state.prevTotals[pKey] : t.grandTotal;
    const diff = t.grandTotal - oldVal;
    state.prevTotals[pKey] = t.grandTotal;

    yBonusCells.push({ text: p.yahtzeeBonus > 0 ? '+' + p.yahtzeeBonus : '0', className: colCls });
    grandCells.push({ text: String(t.grandTotal), className: colCls });

    if (diff > 0 || idx === scoredPIdx) animQueue.push({ pIdx: idx, from: oldVal, to: t.grandTotal, diff });
  });
  tbody.appendChild(createRow(yBonusCells, 'subtotal-row'));

  if (!isMobile) {
    const grandTr = createRow(grandCells, 'total-row');
    tbody.appendChild(grandTr);
    table.appendChild(tbody);
    animQueue.forEach(item => animateScoreCounter(grandTr.children[item.pIdx + 1], item, grandTr.children[item.pIdx + 1]));
  } else {
    table.appendChild(tbody);
    table.querySelectorAll('tr').forEach(tr => {
      if (tr.children.length === count + 1) {
        tr.children[0].style.width = cols[0].style.width;
        for (let i = 0; i < count; i++) tr.children[i + 1].style.width = colWidths.at(i);
      }
    });
    renderMobileBottomDock(colWidths, animQueue);
  }
}

function renderAll(animate = false) {
  document.getElementById('screen-game')?.classList.toggle('is-physical-mode', state.mode === 'physical');
  renderDice(animate);
  updateRollControls();
  renderScoreTable();
}
