const state = {
  themeIndex: 0,
  showHints: true,
  mode: 'virtual',
  playerNames: ['Игрок 1', 'Игрок 2'],
  players: new Array(),
  onlineIds: new Set(),
  currentPlayerIndex: 0,
  round: 1,
  dice: '1,2,3,4,5'.split(',').map(Number),
  held: [false, false, false, false, false],
  rollsLeft: 3,
  hasRolledThisTurn: false,
  highlightedIndices: new Array(),
  lastAnnouncedKey: '',
  reactionCooldown: false,
  lastScoredCell: ''
};

function assignRandomColors(count) {
  const pool = [...PLAYER_COLORS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return Array.from({ length: count }, (_, idx) => pool[idx % pool.length]);
}

function isMyTurn() {
  if (state.mode !== 'online') return true;
  const active = state.players[state.currentPlayerIndex];
  return active && active.peerId === net.myId;
}

function getComboIndices(categoryId, dice) {
  const counts = new Array(7).fill(0);
  dice.forEach(d => counts[d]++);
  const res = new Array();

  const upperMap = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 };
  if (upperMap[categoryId]) {
    const target = upperMap[categoryId];
    dice.forEach((d, i) => { if (d === target) res.push(i); });
    return res;
  }

  if (categoryId === 'threeKind' || categoryId === 'fourKind') {
    const need = categoryId === 'threeKind' ? 3 : 4;
    let targetVal = 0;
    for (let v = 1; v <= 6; v++) { if (counts[v] >= need) targetVal = v; }
    if (!targetVal) return res;
    dice.forEach((d, i) => { if (d === targetVal && res.length < need) res.push(i); });
    return res;
  }

  if (categoryId === 'fullHouse') {
    const maxC = Math.max(...counts);
    if ((counts.includes(3) && counts.includes(2)) || maxC === 5) return '0,1,2,3,4'.split(',').map(Number);
    return res;
  }

  if (categoryId === 'smallStraight') {
    const seqs = ['1,2,3,4', '2,3,4,5', '3,4,5,6'];
    for (const s of seqs) {
      const nums = s.split(',').map(Number);
      if (nums.every(n => dice.includes(n))) {
        nums.forEach(n => res.push(dice.indexOf(n)));
        return res;
      }
    }
    return res;
  }

  if (categoryId === 'largeStraight') {
    const unique = [...new Set(dice)].sort((a, b) => a - b).join('');
    if (unique === '12345' || unique === '23456') return '0,1,2,3,4'.split(',').map(Number);
    return res;
  }

  if (categoryId === 'yahtzee') {
    if (Math.max(...counts) === 5) return '0,1,2,3,4'.split(',').map(Number);
    return res;
  }

  if (categoryId === 'chance') return '0,1,2,3,4'.split(',').map(Number);
  return res;
}
function calculateScore(categoryId, dice) {
  const counts = new Array(7).fill(0);
  let sum = 0;
  for (const d of dice) { counts[d]++; sum += d; }
  const maxCount = Math.max(...counts);
  const uniqueSorted = [...new Set(dice)].sort((a, b) => a - b);

  switch (categoryId) {
    case 'ones': return counts.at(1) * 1;
    case 'twos': return counts.at(2) * 2;
    case 'threes': return counts.at(3) * 3;
    case 'fours': return counts.at(4) * 4;
    case 'fives': return counts.at(5) * 5;
    case 'sixes': return counts.at(6) * 6;
    case 'threeKind': return maxCount >= 3 ? sum : 0;
    case 'fourKind': return maxCount >= 4 ? sum : 0;
    case 'fullHouse': return (counts.includes(3) && counts.includes(2)) || maxCount === 5 ? 25 : 0;
    case 'smallStraight': {
      const str = uniqueSorted.join('');
      return str.includes('1234') || str.includes('2345') || str.includes('3456') ? 30 : 0;
    }
    case 'largeStraight': {
      const str = uniqueSorted.join('');
      return str === '12345' || str === '23456' ? 40 : 0;
    }
    case 'yahtzee': return maxCount === 5 ? 50 : 0;
    case 'chance': return sum;
    default: return 0;
  }
}

function getPlayerTotals(player) {
  const upperIds = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
  const lowerIds = ['threeKind', 'fourKind', 'fullHouse', 'smallStraight', 'largeStraight', 'yahtzee', 'chance'];
  let upperSum = 0;
  for (const id of upperIds) if (typeof player.scores[id] === 'number') upperSum += player.scores[id];
  const bonus = upperSum >= 63 ? 35 : 0;
  let lowerSum = 0;
  for (const id of lowerIds) if (typeof player.scores[id] === 'number') lowerSum += player.scores[id];
  return { upperSum, bonus, lowerSum, yahtzeeBonus: player.yahtzeeBonus, grandTotal: upperSum + bonus + lowerSum + player.yahtzeeBonus };
}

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
function renderPlayersSetup() {
  document.getElementById('player-count').textContent = state.playerNames.length;
  const list = document.getElementById('players-list');
  list.innerHTML = '';

  state.playerNames.forEach((name, idx) => {
    const row = document.createElement('div');
    row.className = 'player-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'player-input';
    input.value = name;
    input.maxLength = 16;
    input.placeholder = 'Игрок ' + (idx + 1);
    input.addEventListener('input', (e) => { state.playerNames[idx] = e.target.value; });
    row.appendChild(input);

    if (state.playerNames.length > 2) {
      const del = document.createElement('button');
      del.className = 'icon-btn';
      del.textContent = '✕';
      del.addEventListener('click', () => { state.playerNames.splice(idx, 1); renderPlayersSetup(); });
      row.appendChild(del);
    }
    list.appendChild(row);
  });
}

function resetTurn() {
  state.held = [false, false, false, false, false];
  state.rollsLeft = 3;
  state.hasRolledThisTurn = false;
  state.highlightedIndices = new Array();
  state.lastAnnouncedKey = '';
}

function startGame() {
  const colors = assignRandomColors(state.playerNames.length);
  state.players = state.playerNames.map((name, i) => ({
    name: name.trim() || 'Игрок ' + (i + 1),
    color: colors[i],
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.lastScoredCell = '';
  resetTurn();

  document.getElementById('modal-mode-setup').classList.remove('active');
  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  renderAll();
  showToast('Первым ходит ' + state.players.at(0).name + '!');
}

function handleRollAction(animate = true) {
  if (!isMyTurn() || state.rollsLeft <= 0) return;

  sound.roll();
  state.rollsLeft--;
  state.hasRolledThisTurn = true;

  if (state.mode === 'virtual' || state.mode === 'online') {
    for (let i = 0; i < 5; i++) {
      if (!state.held[i]) state.dice[i] = Math.floor(Math.random() * 6) + 1;
    }
  }
  checkSpecialCombos();
  renderAll(animate);
  if (state.mode === 'online') broadcastState(animate, '');
}

function shiftDieValue(index, delta) {
  if (state.mode !== 'physical' || !state.hasRolledThisTurn || state.held[index]) return;
  sound.tick();
  let next = state.dice[index] + delta;
  if (next > 6) next = 1;
  if (next < 1) next = 6;
  state.dice[index] = next;
  checkSpecialCombos();
  renderDice(false);
  renderScoreTable();
}

function toggleHold(index) {
  if (!isMyTurn() || !state.hasRolledThisTurn || state.rollsLeft === 0) return;

  sound.hold();
  state.held[index] = !state.held[index];
  renderDice(false);
  updateRollControls();
  if (state.mode === 'online') broadcastState(false, '');
}

function selectCategory(categoryId) {
  if (!isMyTurn() || !state.hasRolledThisTurn) return;

  const player = state.players[state.currentPlayerIndex];
  if (typeof player.scores[categoryId] === 'number') return;

  if (calculateScore('yahtzee', state.dice) === 50 && player.scores.yahtzee === 50) {
    player.yahtzeeBonus += 100;
  }

  player.scores[categoryId] = calculateScore(categoryId, state.dice);
  state.lastScoredCell = state.currentPlayerIndex + ':' + categoryId;
  sound.score();

  if (state.currentPlayerIndex < state.players.length - 1) {
    state.currentPlayerIndex++;
  } else {
    state.currentPlayerIndex = 0;
    state.round++;
  }

  if (state.round > 13) {
    endGame();
    if (state.mode === 'online') broadcastState(false, 'Партия завершена!');
    return;
  }

  resetTurn();
  const nextMsg = 'Ход переходит к ' + state.players[state.currentPlayerIndex].name;
  renderAll();
  showToast(nextMsg);
  if (state.mode === 'online') broadcastState(false, nextMsg);
}
function renderPlayersSetup() {
  document.getElementById('player-count').textContent = state.playerNames.length;
  const list = document.getElementById('players-list');
  list.innerHTML = '';

  state.playerNames.forEach((name, idx) => {
    const row = document.createElement('div');
    row.className = 'player-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'player-input';
    input.value = name;
    input.maxLength = 16;
    input.placeholder = 'Игрок ' + (idx + 1);
    input.addEventListener('input', (e) => { state.playerNames[idx] = e.target.value; });
    row.appendChild(input);

    if (state.playerNames.length > 2) {
      const del = document.createElement('button');
      del.className = 'icon-btn';
      del.textContent = '✕';
      del.addEventListener('click', () => { state.playerNames.splice(idx, 1); renderPlayersSetup(); });
      row.appendChild(del);
    }
    list.appendChild(row);
  });
}

function resetTurn() {
  state.held = [false, false, false, false, false];
  state.rollsLeft = 3;
  state.hasRolledThisTurn = false;
  state.highlightedIndices = new Array();
  state.lastAnnouncedKey = '';
}

function startGame() {
  const colors = assignRandomColors(state.playerNames.length);
  state.players = state.playerNames.map((name, i) => ({
    name: name.trim() || 'Игрок ' + (i + 1),
    color: colors[i],
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.lastScoredCell = '';
  resetTurn();

  document.getElementById('modal-mode-setup').classList.remove('active');
  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  renderAll();
  showToast('Первым ходит ' + state.players.at(0).name + '!');
}

function handleRollAction(animate = true) {
  if (!isMyTurn() || state.rollsLeft <= 0) return;

  sound.roll();
  state.rollsLeft--;
  state.hasRolledThisTurn = true;

  if (state.mode === 'virtual' || state.mode === 'online') {
    for (let i = 0; i < 5; i++) {
      if (!state.held[i]) state.dice[i] = Math.floor(Math.random() * 6) + 1;
    }
  }
  checkSpecialCombos();
  renderAll(animate);
  if (state.mode === 'online') broadcastState(animate, '');
}

function shiftDieValue(index, delta) {
  if (state.mode !== 'physical' || !state.hasRolledThisTurn || state.held[index]) return;
  sound.tick();
  let next = state.dice[index] + delta;
  if (next > 6) next = 1;
  if (next < 1) next = 6;
  state.dice[index] = next;
  checkSpecialCombos();
  renderDice(false);
  renderScoreTable();
}

function toggleHold(index) {
  if (!isMyTurn() || !state.hasRolledThisTurn || state.rollsLeft === 0) return;

  sound.hold();
  state.held[index] = !state.held[index];
  renderDice(false);
  updateRollControls();
  if (state.mode === 'online') broadcastState(false, '');
}

function selectCategory(categoryId) {
  if (!isMyTurn() || !state.hasRolledThisTurn) return;

  const player = state.players[state.currentPlayerIndex];
  if (typeof player.scores[categoryId] === 'number') return;

  if (calculateScore('yahtzee', state.dice) === 50 && player.scores.yahtzee === 50) {
    player.yahtzeeBonus += 100;
  }

  player.scores[categoryId] = calculateScore(categoryId, state.dice);
  state.lastScoredCell = state.currentPlayerIndex + ':' + categoryId;
  sound.score();

  if (state.currentPlayerIndex < state.players.length - 1) {
    state.currentPlayerIndex++;
  } else {
    state.currentPlayerIndex = 0;
    state.round++;
  }

  if (state.round > 13) {
    endGame();
    if (state.mode === 'online') broadcastState(false, 'Партия завершена!');
    return;
  }

  resetTurn();
  const nextMsg = 'Ход переходит к ' + state.players[state.currentPlayerIndex].name;
  renderAll();
  showToast(nextMsg);
  if (state.mode === 'online') broadcastState(false, nextMsg);
}
function endGame() {
  sound.win();
  renderScoreTable();
  const sorted = [...state.players]
    .map(p => ({ name: p.name, total: getPlayerTotals(p).grandTotal }))
    .sort((a, b) => b.total - a.total);

  const box = document.getElementById('leaderboard');
  box.innerHTML = '';
  sorted.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = idx === 0 ? 'leader-row winner' : 'leader-row';
    const left = document.createElement('span');
    left.textContent = (idx === 0 ? '👑 ' : (idx + 1) + '. ') + p.name;
    const right = document.createElement('strong');
    right.textContent = p.total + ' очк.';
    row.append(left, right);
    box.appendChild(row);
  });
  document.getElementById('modal-gameover').classList.add('active');

  const btnAgain = document.getElementById('btn-play-again');
  if (btnAgain) {
    btnAgain.disabled = false;
    btnAgain.textContent = state.mode === 'online'
      ? 'СЫГРАТЬ ЕЩЁ РАЗ (0/' + state.players.length + ')'
      : 'СЫГРАТЬ ЕЩЁ РАЗ';
  }
}

function renderDice(animate = false) {
  const container = document.getElementById('dice-container');
  container.innerHTML = '';
  const isPhys = state.mode === 'physical';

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
  document.getElementById('current-player-name').textContent = isPlayerOffline ? (p.name + ' (не в сети)') : p.name;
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

const SVG_NS = 'http://' + ['www.w3.org', '2000', 'svg'].join('/');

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

function renderScoreTable() {
  const table = document.getElementById('score-table');
  table.innerHTML = '';
  const thead = document.createElement('thead');
  const headCells = [{ tag: 'th', text: 'Комбинация' }];
  state.players.forEach((p, idx) => {
    const isActive = idx === state.currentPlayerIndex && state.round <= 13;
    const isOffline = state.mode === 'online' && p.peerId && state.onlineIds.size > 0 && !state.onlineIds.has(p.peerId);
    const cHex = p.color ? p.color.hex : PLAYER_COLORS[idx % PLAYER_COLORS.length].hex;
    const cls = (isActive ? 'active-col' : '') + (isOffline ? ' player-offline' : '');
    headCells.push({ tag: 'th', text: p.name, colorHex: cHex, isOffline, className: cls.trim() });
  });
  thead.appendChild(createRow(headCells));
  table.appendChild(thead);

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
  state.players.forEach((p, idx) => {
    const t = getPlayerTotals(p);
    const colCls = (idx === state.currentPlayerIndex && state.round <= 13) ? 'active-col-cell' : '';
    yBonusCells.push({ text: p.yahtzeeBonus > 0 ? '+' + p.yahtzeeBonus : '0', className: colCls });
    grandCells.push({ text: String(t.grandTotal), className: colCls });
  });
  tbody.appendChild(createRow(yBonusCells, 'row-summary'));
  tbody.appendChild(createRow(grandCells, 'row-grand-total'));
  table.appendChild(tbody);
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

function renderAll(animate = false) { renderDice(animate); updateRollControls(); renderScoreTable(); }

function openModeSetup(mode) {
  state.mode = mode;
  const titles = { virtual: 'ВИРТУАЛЬНЫЕ КОСТИ', physical: 'ЖИВЫЕ КОСТИ', online: 'ОНЛАЙН КОМНАТА' };
  document.getElementById('setup-modal-title').textContent = titles[mode] || 'НАСТРОЙКА ПАРТИИ';
  const isOnline = mode === 'online';
  document.getElementById('local-setup-box').classList.toggle('hidden', isOnline);
  document.getElementById('online-setup-box').classList.toggle('hidden', !isOnline);
  if (isOnline) {
    document.getElementById('online-choice-step').classList.remove('hidden');
    document.getElementById('online-join-step').classList.add('hidden');
    document.getElementById('online-lobby').classList.add('hidden');
  } else {
    renderPlayersSetup();
  }
  document.getElementById('modal-mode-setup').classList.add('active');
}

function setMobileModeIndex(idx) {
  const btns = document.querySelectorAll('.seg-btn');
  const tiles = document.querySelectorAll('.mode-tile');
  const thumb = document.getElementById('seg-thumb');
  btns.forEach((b, i) => b.classList.toggle('active', i === idx));
  tiles.forEach((t, i) => t.classList.toggle('mob-active', i === idx));
  if (thumb) thumb.style.transform = 'translateX(' + (idx * 100) + '%)';
}

function applyThemeName(themeName) {
  const theme = THEMES.includes(themeName) ? themeName : 'dark';
  state.themeIndex = THEMES.indexOf(theme);
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-opt-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.themeVal === theme);
  });
  try { localStorage.setItem('yacht_theme', theme); } catch (e) {}
}

function initSettings() {
  try {
    const savedTheme = localStorage.getItem('yacht_theme') || 'dark';
    applyThemeName(savedTheme);

    const savedVol = localStorage.getItem('yacht_vol');
    if (savedVol !== null) {
      const num = Math.max(0, Math.min(100, Number(savedVol)));
      sound.setVolume(num / 100);
      document.getElementById('range-volume').value = num;
      document.getElementById('volume-percent-label').textContent = num + '%';
    }
    const savedSound = localStorage.getItem('yacht_sound');
    if (savedSound !== null) {
      sound.enabled = savedSound === '1';
      document.getElementById('toggle-sound').checked = sound.enabled;
      sound.setVolume(sound.volume);
    }
    const savedHaptics = localStorage.getItem('yacht_haptics');
    if (savedHaptics !== null) {
      sound.haptics = savedHaptics === '1';
      document.getElementById('toggle-haptics').checked = sound.haptics;
    }
    const savedHints = localStorage.getItem('yacht_hints');
    if (savedHints !== null) {
      state.showHints = savedHints === '1';
      document.getElementById('toggle-hints').checked = state.showHints;
    }
  } catch (e) { applyThemeName('dark'); }
}

function bindEvents() {
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setMobileModeIndex(Number(btn.dataset.index)));
  });
  document.querySelectorAll('.mode-tile').forEach(tile => {
    tile.addEventListener('click', () => openModeSetup(tile.dataset.mode));
  });
  document.getElementById('btn-close-setup').addEventListener('click', () => {
    leaveOnlineRoom();
    document.getElementById('modal-mode-setup').classList.remove('active');
  });
  document.getElementById('btn-add-player').addEventListener('click', () => {
    if (state.playerNames.length >= 8) { showToast('Максимум 8 игроков'); return; }
    state.playerNames.push('Игрок ' + (state.playerNames.length + 1));
    renderPlayersSetup();
  });
  document.getElementById('btn-start-game').addEventListener('click', startGame);
  document.getElementById('btn-roll').addEventListener('click', () => handleRollAction(true));

  const reactToggle = document.getElementById('btn-reactions-toggle');
  const reactPopover = document.getElementById('reactions-popover');
  if (reactToggle && reactPopover) {
    reactToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.reactionCooldown) return;
      reactPopover.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!reactPopover.contains(e.target) && e.target !== reactToggle) {
        reactPopover.classList.add('hidden');
      }
    });
  }

  document.getElementById('btn-choose-create').addEventListener('click', createOnlineRoom);
  document.getElementById('btn-choose-join').addEventListener('click', () => {
    document.getElementById('online-choice-step').classList.add('hidden');
    document.getElementById('online-join-step').classList.remove('hidden');
  });
  document.getElementById('btn-back-online-choice').addEventListener('click', () => {
    document.getElementById('online-join-step').classList.add('hidden');
    document.getElementById('online-choice-step').classList.remove('hidden');
  });
  document.getElementById('btn-join-room').addEventListener('click', () => joinOnlineRoom());
  document.getElementById('btn-start-online').addEventListener('click', startOnlineGame);
  document.getElementById('btn-copy-link').addEventListener('click', () => {
    const shareUrl = location.origin + location.pathname + '?room=' + net.roomCode;
    navigator.clipboard?.writeText(shareUrl);
    showToast('Ссылка на комнату ' + net.roomCode + ' скопирована!');
  });

  document.getElementById('btn-settings').addEventListener('click', () => document.getElementById('modal-settings').classList.add('active'));
  document.getElementById('btn-close-settings').addEventListener('click', () => document.getElementById('modal-settings').classList.remove('active'));
  document.querySelectorAll('.theme-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => applyThemeName(btn.dataset.themeVal));
  });
  document.getElementById('range-volume').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    sound.setVolume(val / 100);
    document.getElementById('volume-percent-label').textContent = val + '%';
    try { localStorage.setItem('yacht_vol', String(val)); } catch (err) {}
  });
  document.getElementById('toggle-sound').addEventListener('change', (e) => {
    sound.enabled = e.target.checked;
    sound.setVolume(sound.volume);
    try { localStorage.setItem('yacht_sound', sound.enabled ? '1' : '0'); } catch (err) {}
  });
  document.getElementById('toggle-haptics').addEventListener('change', (e) => {
    sound.haptics = e.target.checked;
    if (sound.haptics) sound.vibrate(25);
    try { localStorage.setItem('yacht_haptics', sound.haptics ? '1' : '0'); } catch (err) {}
  });
  document.getElementById('toggle-hints').addEventListener('change', (e) => {
    state.showHints = e.target.checked;
    if (document.getElementById('screen-game').classList.contains('active')) renderScoreTable();
    try { localStorage.setItem('yacht_hints', state.showHints ? '1' : '0'); } catch (err) {}
  });

  document.getElementById('btn-rules').addEventListener('click', () => document.getElementById('modal-rules').classList.add('active'));
  document.getElementById('btn-close-rules').addEventListener('click', () => document.getElementById('modal-rules').classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  document.getElementById('btn-home').addEventListener('click', () => {
    leaveOnlineRoom();
    document.getElementById('screen-game').classList.remove('active');
    document.getElementById('screen-setup').classList.add('active');
  });
  document.getElementById('btn-play-again').addEventListener('click', () => {
    if (state.mode === 'online') {
      voteForRematch();
    } else {
      document.getElementById('modal-gameover').classList.remove('active');
      startGame();
    }
  });
  document.getElementById('btn-to-menu').addEventListener('click', () => {
    leaveOnlineRoom();
    document.getElementById('modal-gameover').classList.remove('active');
    document.getElementById('screen-game').classList.remove('active');
    document.getElementById('screen-setup').classList.add('active');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSettings();
  renderVisualRules();
  renderReactionsGrid();
  bindEvents();
  setMobileModeIndex(0);

  const urlQuery = new URLSearchParams(location.search);
const autoRoom = urlQuery.get('room');
let savedSession = null;
try { savedSession = JSON.parse(sessionStorage.getItem('yacht_reconnect') || 'null'); } catch (e) {}
if (savedSession && savedSession.code && savedSession.name) {
openModeSetup('online');
document.getElementById('online-my-name').value = savedSession.name;
document.getElementById('room-code-input').value = savedSession.code;
joinOnlineRoom(savedSession.code, savedSession.name);
} else if (autoRoom && /^\d{4}$/.test(autoRoom)) {
openModeSetup('online');
document.getElementById('online-choice-step').classList.add('hidden');
document.getElementById('online-join-step').classList.remove('hidden');
document.getElementById('room-code-input').value = autoRoom;
}
});
