function showToast(msg) {
  const layer = document.getElementById('toast-layer');
  if (!layer || !msg) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  layer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function checkSpecialCombos() {
  if (!state.hasRolledThisTurn || typeof calculateScore !== 'function') {
    state.highlightedIndices = new Array();
    return;
  }
  const priority = new Array(
    'yahtzee', 'largeStraight', 'smallStraight', 'fullHouse', 'fourKind', 'threeKind',
    'sixes', 'fives', 'fours', 'threes', 'twos', 'ones', 'chance'
  );
  for (let i = 0; i < priority.length; i++) {
    const catId = priority[i];
    const pts = calculateScore(catId, state.dice);
    if (pts > 0) {
      state.highlightedIndices = typeof getComboIndices === 'function' ? getComboIndices(catId, state.dice) : new Array();
      if (catId === 'yahtzee') {
        const key = 'yahtzee_' + state.dice.join('');
        if (state.lastAnnouncedKey !== key) {
          state.lastAnnouncedKey = key;
          if (typeof sound !== 'undefined' && sound.yahtzee) sound.yahtzee();
          launchConfetti();
          showToast('🎉 ЯХТА! 50 ОЧКОВ!');
        }
      } else if (catId === 'largeStraight') {
        const key = 'ls_' + state.dice.join('');
        if (state.lastAnnouncedKey !== key) {
          state.lastAnnouncedKey = key;
          if (typeof sound !== 'undefined' && sound.combo) sound.combo();
        }
      }
      return;
    }
  }
  state.highlightedIndices = new Array();
}

function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  if (!layer) return;
  const colors = new Array('#EF4444', '#3B82F6', '#22C55E', '#FACC15', '#A855F7', '#EC4899');
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement('div');
    piece.style.position = 'absolute';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.top = '-14px';
    piece.style.width = (7 + Math.random() * 6) + 'px';
    piece.style.height = (7 + Math.random() * 6) + 'px';
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    piece.style.opacity = '0.95';
    piece.style.transition = 'transform ' + (1.4 + Math.random() * 1.1) + 's cubic-bezier(0.22, 1, 0.36, 1), opacity 1.8s ease';
    layer.appendChild(piece);

    requestAnimationFrame(() => {
      const dx = (Math.random() - 0.5) * 220;
      const dy = window.innerHeight + 60;
      const rot = Math.floor(Math.random() * 720);
      piece.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + rot + 'deg)';
      piece.style.opacity = '0';
    });
    setTimeout(() => piece.remove(), 2600);
  }
}

function renderVisualRules() {
  const list = document.getElementById('visual-combos-list');
  if (!list || typeof CATEGORIES === 'undefined') return;
  list.innerHTML = '';

  CATEGORIES.forEach(cat => {
    const card = document.createElement('div');
    card.className = 'combo-card';

    const textWrap = document.createElement('div');
    textWrap.className = 'combo-card-text';
    const title = document.createElement('strong');
    title.textContent = cat.name;
    const desc = document.createElement('span');
    desc.textContent = cat.desc || '';
    textWrap.append(title, desc);

    const diceRow = document.createElement('div');
    diceRow.className = 'mini-dice-row';
    const sampleArr = String(cat.sample || '1,2,3,4,5').split(',').map(Number);
    const activeSet = new Set(String(cat.active || '').split(',').filter(Boolean).map(Number));

    sampleArr.forEach((val, idx) => {
      const md = document.createElement('div');
      md.className = 'mini-die' + (activeSet.size > 0 && !activeSet.has(idx) ? ' dimmed' : '');
      const pips = (typeof PIP_MAP !== 'undefined' && PIP_MAP[val]) ? PIP_MAP[val] : new Array();
      for (let c = 0; c < 9; c++) {
        const dot = document.createElement('span');
        if (pips.includes(c)) dot.className = 'pip';
        md.appendChild(dot);
      }
      diceRow.appendChild(md);
    });

    card.append(textWrap, diceRow);
    list.appendChild(card);
  });
}

function renderReactionsGrid() {
  const grid = document.getElementById('reactions-grid');
  if (!grid || typeof REACTIONS === 'undefined') return;
  grid.innerHTML = '';

  REACTIONS.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reaction-choice-btn';
    btn.textContent = item.emoji;
    btn.addEventListener('click', () => {
      if (state.reactionCooldown) return;
      state.reactionCooldown = true;
      document.getElementById('reactions-popover')?.classList.add('hidden');
      if (typeof sendOnlineReaction === 'function') sendOnlineReaction(item.id);
      setTimeout(() => { state.reactionCooldown = false; }, 2200);
    });
    grid.appendChild(btn);
  });
}

function showFloatingReaction(reactionIdOrEmoji, senderName, colorHex, xPct = 50, yPct = 40) {
  const layer = document.getElementById('reactions-layer');
  if (!layer) return;

  const found = (typeof REACTIONS !== 'undefined')
    ? REACTIONS.find(r => r.id === reactionIdOrEmoji || r.emoji === reactionIdOrEmoji)
    : null;
  const displayEmoji = found ? found.emoji : reactionIdOrEmoji;
  const soundId = found ? found.id : reactionIdOrEmoji;

  const bubble = document.createElement('div');
  bubble.className = 'reaction-bubble';
  bubble.style.left = xPct + '%';
  bubble.style.top = yPct + '%';
  bubble.style.setProperty('--rx-color', colorHex || '#3B82F6');

  const circle = document.createElement('div');
  circle.className = 'reaction-circle';
  circle.textContent = displayEmoji;

  const tag = document.createElement('div');
  tag.className = 'reaction-sender-tag';
  tag.textContent = senderName || 'Игрок';

  bubble.append(circle, tag);
  layer.appendChild(bubble);
  if (typeof sound !== 'undefined' && sound.reaction) sound.reaction(soundId);
  setTimeout(() => bubble.remove(), 2450);
}
