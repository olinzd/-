let prevColWidths = [];
let colAnimRaf = 0;
let cachedTheadSig = '';
let cachedDockSig = '';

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
