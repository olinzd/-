function showToast(text, type = 'normal', duration = 2600) {
  const layer = document.getElementById('toast-layer');
  const el = document.createElement('div');
  el.className = 'toast';
  if (type === 'combo') el.classList.add('combo-toast');
  if (type === 'yahtzee') el.classList.add('yahtzee-toast');
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, duration);
}

function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  const colors = ['#F59E0B', '#3B82F6', '#10B981', '#EC4899', '#8B5CF6', '#EF4444'];
  for (let i = 0; i < 65; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
    p.style.animationDelay = (Math.random() * 0.35) + 's';
    layer.appendChild(p);
    setTimeout(() => p.remove(), 3800);
  }
}

function spawnReactionBubble(reactionId, authorName, colorObj) {
  const item = REACTIONS.find(r => r.id === reactionId);
  if (!item) return;
  sound.reaction(reactionId);

  const layer = document.getElementById('reactions-layer');
  if (!layer) return;

  const bubble = document.createElement('div');
  bubble.className = 'reaction-bubble';
  const leftPos = 14 + Math.random() * 68;
  bubble.style.left = leftPos + '%';

  const palette = colorObj || PLAYER_COLORS[0];
  bubble.style.setProperty('--bubble-color', palette.hex);
  bubble.style.setProperty('--bubble-bg', palette.bg);

  const circle = document.createElement('div');
  circle.className = 'reaction-circle';
  circle.textContent = item.emoji;

  const badge = document.createElement('div');
  badge.className = 'reaction-author';
  const cleanName = (authorName || 'Игрок').trim();
  badge.textContent = cleanName.length > 8 ? cleanName.slice(0, 8) + '…' : cleanName;

  const inner = document.createElement('div');
  inner.className = 'reaction-inner';
  inner.append(circle, badge);

  bubble.appendChild(inner);
  layer.appendChild(bubble);
  setTimeout(() => bubble.remove(), 2900);
}

function triggerReaction(reactionId) {
  if (state.reactionCooldown) return;
  state.reactionCooldown = true;

  const triggerBtn = document.getElementById('btn-reactions-toggle');
  const popover = document.getElementById('reactions-popover');
  if (popover) popover.classList.add('hidden');
  if (triggerBtn) triggerBtn.classList.add('cooldown');

  setTimeout(() => {
    state.reactionCooldown = false;
    if (triggerBtn) triggerBtn.classList.remove('cooldown');
  }, 1200);

  let sender = state.players[state.currentPlayerIndex];
  if (state.mode === 'online') {
    const me = state.players.find(p => p.peerId === net.myId);
    if (me) sender = me;
  }
  const authorName = sender ? sender.name : 'Игрок';
  const colorObj = sender && sender.color ? sender.color : PLAYER_COLORS[0];

  spawnReactionBubble(reactionId, authorName, colorObj);

  if (state.mode === 'online' && net.roomCode) {
    const rid = Date.now() + '-' + Math.random();
    net.lastReactionId = rid;
    rtdb.ref('rooms/' + net.roomCode + '/lastReaction').set({
      id: rid,
      reactionId,
      authorName,
      color: colorObj
    }).catch(() => {});
  }
}

function checkSpecialCombos() {
  if (!state.hasRolledThisTurn) return;
  const activePlayer = state.players[state.currentPlayerIndex];
  const priority = [
    { id: 'yahtzee', label: '🎉 ЯХТА! Пять одинаковых!', type: 'yahtzee' },
    { id: 'largeStraight', label: '🔥 Большой стрит!', type: 'combo' },
    { id: 'smallStraight', label: '✨ Малый стрит!', type: 'combo' },
    { id: 'fullHouse', label: '🏠 Фулл-хаус!', type: 'combo' },
    { id: 'fourKind', label: '💥 Каре!', type: 'combo' },
    { id: 'threeKind', label: '🎲 Тройка!', type: 'combo' }
  ];

  for (const item of priority) {
    const alreadyFilled = activePlayer && activePlayer.scores && typeof activePlayer.scores[item.id] === 'number';
    if (alreadyFilled && item.id !== 'yahtzee') continue;

    if (calculateScore(item.id, state.dice) > 0) {
      const key = state.round + '-' + state.currentPlayerIndex + '-' + item.id + '-' + state.dice.join('');
      state.highlightedIndices = getComboIndices(item.id, state.dice);
      if (state.lastAnnouncedKey !== key) {
        state.lastAnnouncedKey = key;
        if (item.id === 'yahtzee') {
          sound.yahtzee();
          launchConfetti();
          showToast(item.label, 'yahtzee', 3600);
        } else if (item.id !== 'threeKind') {
          sound.combo();
          showToast(item.label, 'combo', 2400);
        }
      }
      return;
    }
  }
  state.highlightedIndices = new Array();
}

function renderReactionsGrid() {
  const grid = document.getElementById('reactions-grid');
  if (!grid) return;
  grid.innerHTML = '';
  REACTIONS.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'react-item-btn';
    btn.textContent = item.emoji;
    btn.addEventListener('click', () => triggerReaction(item.id));
    grid.appendChild(btn);
  });
}

function renderVisualRules() {
  const box = document.getElementById('visual-combos-list');
  box.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const card = document.createElement('div');
    card.className = 'combo-card';
    const info = document.createElement('div');
    info.className = 'combo-card-text';
    const title = document.createElement('strong');
    title.textContent = cat.name;
    const desc = document.createElement('span');
    desc.textContent = cat.desc;
    info.append(title, desc);

    const diceRow = document.createElement('div');
    diceRow.className = 'mini-dice-row';
    const vals = cat.sample.split(',').map(Number);
    const activeSet = cat.active.split(',').map(Number);

    vals.forEach((v, idx) => {
      const d = document.createElement('div');
      d.className = activeSet.includes(idx) ? 'mini-die' : 'mini-die dimmed';
      const pips = PIP_MAP[v];
      for (let c = 0; c < 9; c++) {
        const dot = document.createElement('span');
        if (pips.includes(c)) dot.className = 'pip';
        d.appendChild(dot);
      }
      diceRow.appendChild(d);
    });
    card.append(info, diceRow);
    box.appendChild(card);
  });
}
