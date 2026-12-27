let prevColWidths = [];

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

  const nextWidths = [];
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

  const canAnimate = prevColWidths.length === nextWidths.length;
  for (let i = 0; i < nextWidths.length; i++) {
    const col = colgroup.children.item(i);
    if (canAnimate) col.style.width = prevColWidths[i] + '%';
  }

  if (canAnimate) {
    void table.offsetWidth;
    requestAnimationFrame(() => {
      for (let i = 0; i < nextWidths.length; i++) {
        colgroup.children.item(i).style.width = nextWidths[i] + '%';
      }
    });
  } else {
    for (let i = 0; i < nextWidths.length; i++) {
      colgroup.children.item(i).style.width = nextWidths[i] + '%';
    }
  }
  prevColWidths = nextWidths;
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
        display = state.showHints ? String(pot) : '•';
        if (state.showHints) cls += pot > 0 ? ' available' : ' zero-option';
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

  applyColumnWidths(table);
  thead.innerHTML = '';
  tbody.innerHTML = '';

