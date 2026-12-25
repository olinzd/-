const SVG_NS = 'http://' + ['www.w3.org', '2000', 'svg'].join('/');

function renderDice(animate = false) {
  const container = document.getElementById('dice-container');
  container.innerHTML = '';
  const isPhys = state.mode === 'physical';

  const activePlayer = state.players[state.currentPlayerIndex];
  const skinId = (activePlayer && activePlayer.equipped && activePlayer.equipped.diceSkin)
    ? activePlayer.equipped.diceSkin
    : ((typeof authState !== 'undefined' && authState.profile && authState.profile.equipped)
      ? (authState.profile.equipped.diceSkin || 'classic')
      : 'classic');
  container.className = 'dice-container dice-skin-' + skinId;

  state.dice.forEach((value, idx) => {
    const slot = document.createElement('div');
    slot.className = 'die-slot';

    if (isPhys) {
      const upBtn = document.createElement('button');
      upBtn.className = 'scroll-arrow';
      upBtn.textContent = '▲';
      upBtn.disabled = !state.hasRolledThisTurn || state.held[idx];
      upBtn.addEventListener('click', () => shiftDieValue(idx, 1));
      slot.appendChild(upBtn);
    }

    const dieEl = document.createElement('div');
    dieEl.className = 'die';
    if (!state.hasRolledThisTurn) dieEl.classList.add('unrolled');
    if (state.held[idx]) dieEl.classList.add('held');
    if (animate && !state.held[idx] && !isPhys) dieEl.classList.add('rolling');
    if (state.highlightedIndices.includes(idx)) dieEl.classList.add('combo-highlight');

    const pips = PIP_MAP[value];
    for (let c = 0; c < 9; c++) {
      const span = document.createElement('span');
      if (pips.includes(c)) span.className = 'pip';
      dieEl.appendChild(span);
    }

    dieEl.addEventListener('click', () => toggleHold(idx));
    dieEl.addEventListener('wheel', (e) => {
      if (!isPhys) return;
      e.preventDefault();
      shiftDieValue(idx, e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
    slot.appendChild(dieEl);

    if (isPhys) {
      const downBtn = document.createElement('button');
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
  const emojiPrefix = (p.equipped && p.equipped.nickEmoji) ? (p.equipped.nickEmoji + ' ') : '';
  document.getElementById('current-player-name').textContent = emojiPrefix + (isPlayerOffline ? (p.name + ' (не в сети)') : p.name);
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
      sound.myTurn();
    }
  }
  net.lastWasMyTurn = highlightMyTurn;

  const reactToggle = document.getElementById('btn-reactions-toggle');
  const reactPopover = document.getElementById('reactions-popover');
  if (reactToggle) reactToggle.classList.toggle('hidden', !isOnline);
  if (!isOnline && reactPopover) reactPopover.classList.add('hidden');

  const hint = document.getElementById('dice-hint');
  if (isOnline && !myTurn) {
    badge.textContent = isPlayerOffline ? (p.name.toUpperCase() + ' ОТКЛЮЧИЛСЯ...') : ('ХОДИТ ' + p.name.toUpperCase() + '...');
    hint.textContent = isPlayerOffline ? 'Игрок потерял связь — ждём переподключения' : 'Наблюдайте за бросками соперника';
  } else if (!isPhys) {
    badge.textContent = canRoll ? 'БРОСОК ' + rollNum + ' ИЗ 3 • НАЖМИ' : 'БРОСОК 3 ИЗ 3 • ВЫБЕРИ ОЧКИ';
    if (!state.hasRolledThisTurn) hint.textContent = p.name + ', нажмите на плашку броска выше';
    else if (state.rollsLeft > 0) hint.textContent = 'Кликните по костям для холда или выберите строчку';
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
      const dot = document.createElement('span');
      dot.className = 'player-color-dot';
      dot.style.backgroundColor = cell.isOffline ? '#64748B' : cell.colorHex;
      el.appendChild(dot);
      if (cell.nickEmoji) {
        const em = document.createElement('span');
        em.className = 'nick-status-emoji';
        em.textContent = cell.nickEmoji + ' ';
        el.appendChild(em);
      }
      el.appendChild(document.createTextNode(cell.text));
      if (cell.isOffline) {
        const tag = document.createElement('span');
        tag.className = 'offline-tag';
        tag.textContent = 'офлайн';
        el.appendChild(tag);
      }
    } else if (cell.hasCross) {
      const valSpan = document.createElement('span');
      valSpan.className = 'score-val';
      valSpan.textContent = cell.text;
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.classList.add('cell-cross-svg');
      if (cell.animateCross) svg.classList.add('animate-draw');
      const l1 = document.createElementNS(SVG_NS, 'line');
      l1.setAttribute('x1', '4'); l1.setAttribute('y1', '4'); l1.setAttribute('x2', '96'); l1.setAttribute('y2', '96');
      l1.classList.add('line-1');
      const l2 = document.createElementNS(SVG_NS, 'line');
      l2.setAttribute('x1', '96'); l2.setAttribute('y1', '4'); l2.setAttribute('x2', '4'); l2.setAttribute('y2', '96');
      l2.classList.add('line-2');
      svg.append(l1, l2);
      el.append(svg, valSpan);
    } else {
      el.textContent = cell.text;
    }
    if (cell.className) el.className = cell.className;
    if (cell.colSpan) el.colSpan = cell.colSpan;
    if (cell.catId) {
      el.addEventListener('click', () => selectCategory(cell.catId));
      if (window.matchMedia('(hover: hover)').matches) {
        el.addEventListener('mouseenter', () => {
          state.highlightedIndices = getComboIndices(cell.catId, state.dice);
          renderDice(false);
        });
        el.addEventListener('mouseleave', () => {
          checkSpecialCombos();
          renderDice(false);
        });
      }
    }
    tr.appendChild(el);
  });
  return tr;
}
function buildCategoryRow(cat) {
  const cells = [{ text: cat.name }];
  state.players.forEach((p, idx) => {
    const val = p.scores[cat.id];
    const isColActive = idx === state.currentPlayerIndex && state.round <= 13;
    const colCls = isColActive ? ' active-col-cell' : '';
    const isActivePlayer = isColActive && isMyTurn();

    if (typeof val === 'number') {
      const cellKey = idx + ':' + cat.id;
      const isFresh = state.lastScoredCell === cellKey;
      if (isFresh) state.lastScoredCell = '';
      cells.push({
        text: String(val),
        className: 'score-cell filled' + colCls,
        hasCross: true,
        animateCross: isFresh
      });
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

function animateScoreCounter(targetEl, item) {
  if (!targetEl) return;
  const lvl = item.diff >= 50 ? 4 : item.diff >= 30 ? 3 : item.diff >= 15 ? 2 : 1;
  const hasFire = lvl >= 3;
  if (hasFire) sound.reaction('fire');

  targetEl.textContent = '';
  const wrap = document.createElement('span');
  wrap.className = 'score-counter-wrap';

  if (hasFire) {
    const fire = document.createElement('span');
    fire.className = 'score-fire-bg';
    fire.textContent = '🔥';
    wrap.appendChild(fire);
  }

  const numSpan = document.createElement('span');
  numSpan.className = 'score-counter-num ticking-lvl-' + lvl;
  numSpan.textContent = String(item.from);
  wrap.appendChild(numSpan);
  targetEl.appendChild(wrap);

  const duration = 380 + lvl * 130;
  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(item.from + (item.to - item.from) * eased);
    numSpan.textContent = String(current);
    if (progress < 1) requestAnimationFrame(step);
    else numSpan.textContent = String(item.to);
  };
  requestAnimationFrame(step);
}

function renderMobileBottomDock(colWidths, animQueue) {
  const dock = document.getElementById('mobile-bottom-dock');
  if (!dock) return;
  const isMobile = window.innerWidth <= 960;
  if (!isMobile || state.players.length === 0) {
    dock.innerHTML = '';
    return;
  }

  dock.innerHTML = '';
  const lead = document.createElement('div');
  lead.className = 'dock-lead';
  lead.innerHTML = '<span class="dock-lead-top">ИГРОКИ</span><span class="dock-lead-bot">ИТОГО</span>';
  dock.appendChild(lead);

  const playersWrap = document.createElement('div');
  playersWrap.className = 'dock-players';

  const cardEls = new Array();
  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const isActive = idx === state.currentPlayerIndex && state.round <= 13;
    const isOffline = state.mode === 'online' && p.peerId && state.onlineIds.size > 0 && !state.onlineIds.has(p.peerId);
    const cHex = p.color ? p.color.hex : PLAYER_COLORS[idx % PLAYER_COLORS.length].hex;
    const nickBg = (p.equipped && p.equipped.nickBg) ? p.equipped.nickBg : 'default';
    const nickEmoji = (p.equipped && p.equipped.nickEmoji) ? p.equipped.nickEmoji : '';

    const col = document.createElement('div');
    col.className = 'dock-player-col nick-bg-' + nickBg + (isActive ? ' active' : '') + (isOffline ? ' offline' : '');
    if (colWidths[idx]) {
      col.style.flexBasis = colWidths[idx];
      col.style.width = colWidths[idx];
    }

    const nameRow = document.createElement('div');
    nameRow.className = 'dock-player-name';
    const dot = document.createElement('span');
    dot.className = 'player-color-dot';
    dot.style.backgroundColor = isOffline ? '#64748B' : cHex;
    nameRow.appendChild(dot);
    if (nickEmoji) {
      const em = document.createElement('span');
      em.className = 'nick-status-emoji';
      em.textContent = nickEmoji + ' ';
      nameRow.appendChild(em);
    }
    nameRow.appendChild(document.createTextNode(p.name));

    const scoreRow = document.createElement('div');
    scoreRow.className = 'dock-player-score';
    scoreRow.textContent = String(t.grandTotal);

    col.append(nameRow, scoreRow);
    playersWrap.appendChild(col);
    cardEls.push(scoreRow);
  });

  dock.appendChild(playersWrap);
  animQueue.forEach(item => animateScoreCounter(cardEls[item.pIdx], item));
}

function renderScoreTable() {
  const table = document.getElementById('score-table');
  const wrapper = table.parentElement;

  const count = state.players.length;
  const isMobile = window.innerWidth <= 960;
  if (wrapper) {
    wrapper.classList.toggle('no-hscroll', isMobile && count <= 4);
  }

  let colgroup = table.querySelector('colgroup');
  if (!colgroup || colgroup.children.length !== count + 1) {
    table.innerHTML = '';
    colgroup = document.createElement('colgroup');
    for (let i = 0; i < count + 1; i++) {
      colgroup.appendChild(document.createElement('col'));
    }
    table.appendChild(colgroup);
  }

  const cols = colgroup.children;
  cols[0].style.width = isMobile ? '108px' : '195px';
  const colWidths = new Array();

  if (!isMobile) {
    const pct = (100 / Math.max(1, count)).toFixed(2) + '%';
    for (let i = 0; i < count; i++) {
      cols[i + 1].style.width = pct;
      colWidths.push(pct);
    }
  } else if (count <= 4) {
    const activeIdx = state.round <= 13 ? state.currentPlayerIndex : 0;
    const weights = state.players.map((_, idx) => (idx === activeIdx ? 1.65 : 0.85));
    const sumW = weights.reduce((a, b) => a + b, 0);
    weights.forEach((w, i) => {
      const pct = ((w / sumW) * 100).toFixed(2) + '%';
      cols[i + 1].style.width = pct;
      colWidths.push(pct);
    });
  } else {
    const activeIdx = state.round <= 13 ? state.currentPlayerIndex : 0;
    for (let i = 0; i < count; i++) {
      const px = i === activeIdx ? '104px' : '56px';
      cols[i + 1].style.width = px;
      colWidths.push(px);
    }
  }

  const oldThead = table.querySelector('thead');
  const oldTbody = table.querySelector('tbody');
  if (oldThead) oldThead.remove();
  if (oldTbody) oldTbody.remove();

  if (!isMobile) {
    const thead = document.createElement('thead');
    const headCells = [{ tag: 'th', text: 'Комбинация' }];
    state.players.forEach((p, idx) => {
      const isActive = idx === state.currentPlayerIndex && state.round <= 13;
      const isOffline = state.mode === 'online' && p.peerId && state.onlineIds.size > 0 && !state.onlineIds.has(p.peerId);
      const cHex = p.color ? p.color.hex : PLAYER_COLORS[idx % PLAYER_COLORS.length].hex;
      const nickBg = (p.equipped && p.equipped.nickBg) ? p.equipped.nickBg : 'default';
      const nickEmoji = (p.equipped && p.equipped.nickEmoji) ? p.equipped.nickEmoji : '';
      const cls = 'player-col nick-bg-' + nickBg + ' ' + (isActive ? 'active-col' : 'inactive-col') + (isOffline ? ' player-offline' : '');
      headCells.push({ tag: 'th', text: p.name, colorHex: cHex, nickEmoji, isOffline, className: cls.trim() });
    });
    thead.appendChild(createRow(headCells));
    table.appendChild(thead);
  }

  const tbody = document.createElement('tbody');
  const spanAll = state.players.length + 1;

  tbody.appendChild(createRow([{ text: 'Верхняя секция (Бонус +35 от 63 очк.)', colSpan: spanAll }], 'row-section-header'));
  CATEGORIES.filter(c => c.section === 'upper').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const upperCells = [{ text: 'Сумма верха' }];
  const bonusCells = [{ text: 'Бонус (+35)' }];
  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const colCls = (idx === state.currentPlayerIndex && state.round <= 13) ? 'active-col-cell' : '';
    upperCells.push({ text: t.upperSum + ' / 63', className: colCls });
    bonusCells.push({ text: t.bonus > 0 ? '+35' : '0', className: colCls });
  });
  tbody.appendChild(createRow(upperCells, 'row-summary'));
  tbody.appendChild(createRow(bonusCells, 'row-summary'));

  tbody.appendChild(createRow([{ text: 'Нижняя секция', colSpan: spanAll }], 'row-section-header'));
  CATEGORIES.filter(c => c.section === 'lower').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const yBonusCells = [{ text: 'Бонус Яхта (+100)' }];
  const grandCells = [{ text: 'ИТОГО' }];
  const animQueue = new Array();

  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const colCls = (idx === state.currentPlayerIndex && state.round <= 13) ? 'active-col-cell' : '';
    const pKey = p.peerId || ('p_' + idx);
    const oldVal = typeof state.prevTotals[pKey] === 'number' ? state.prevTotals[pKey] : t.grandTotal;
    const diff = t.grandTotal - oldVal;
    state.prevTotals[pKey] = t.grandTotal;

    yBonusCells.push({ text: p.yahtzeeBonus > 0 ? '+' + p.yahtzeeBonus : '0', className: colCls });
    grandCells.push({ text: String(t.grandTotal), className: colCls });

    if (diff > 0) {
      animQueue.push({ pIdx: idx, from: oldVal, to: t.grandTotal, diff });
    }
  });
  tbody.appendChild(createRow(yBonusCells, 'row-summary'));

  if (!isMobile) {
    const grandTr = createRow(grandCells, 'row-grand-total');
    tbody.appendChild(grandTr);
    table.appendChild(tbody);
    animQueue.forEach(item => animateScoreCounter(grandTr.children[item.pIdx + 1], item));
  } else {
    table.appendChild(tbody);
    renderMobileBottomDock(colWidths, animQueue);
  }
}

function renderAll(animate = false) { renderDice(animate); updateRollControls(); renderScoreTable(); }
