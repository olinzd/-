const HUB_TABS = Array.of('shop', 'play', 'profile');

function switchHubTab(tabName) {
  const target = HUB_TABS.includes(tabName) ? tabName : 'play';

  if (target === 'shop' && !isUserLoggedIn()) {
    showToast('🔒 Войдите через Google, чтобы открыть Магазин');
    switchHubTab('profile');
    return;
  }

  if (typeof hub3d !== 'undefined' && hub3d.previewActive && typeof exitScenePreviewMode === 'function') {
    exitScenePreviewMode();
  }
  if (typeof setHubSceneZone === 'function') {
    setHubSceneZone(target);
  }

  const idx = HUB_TABS.indexOf(target);
  const logged = isUserLoggedIn();
  const activeViewId = target === 'profile'
    ? (logged ? 'view-profile' : 'view-guest-auth')
    : 'view-' + target;

  document.querySelectorAll('.hub-view').forEach(sec => {
    sec.classList.toggle('active', sec.id === activeViewId);
  });

  document.querySelectorAll('.pc-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.navTab === target);
  });

  document.querySelectorAll('.ios-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.navTab === target);
  });

  const pill = document.getElementById('ios-nav-pill');
  if (pill) pill.style.transform = 'translateX(' + (idx * 100) + '%)';

  if (target === 'profile' && logged) {
    if (typeof toggleNicknameEdit === 'function') toggleNicknameEdit(false);
    if (typeof renderProfileUI === 'function') renderProfileUI();
    if (typeof updateHotbarLabels === 'function') updateHotbarLabels();
  }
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
      del.type = 'button';
      del.className = 'icon-btn';
      del.textContent = '✕';
      del.addEventListener('click', () => { state.playerNames.splice(idx, 1); renderPlayersSetup(); });
      row.appendChild(del);
    }
    list.appendChild(row);
  });
}

function resetTurn(diceCount = 5) {
  state.dice = Array.from({ length: diceCount }, () => 1);
  state.held = Array.from({ length: diceCount }, () => false);
  state.rollsLeft = 3;
  state.hasRolledThisTurn = state.mode === 'physical';
  state.highlightedIndices = Array.of();
  state.previewIndices = Array.of();
  state.lastAnnouncedKey = '';
}

function startGame() {
  state.gameVariant = 'classic';
  state.jokerRule = true;
  state.turnTimeLimit = 0;
  state.classicTurnDeadline = 0;
  state.chaosEvents = Array.of();
  state.chaosRedCell = '';
  state.chaosFlipDeg = 0;
  state.chaosTurnDeadline = 0;
  state.chaosBurnPauseUntil = 0;
  if (typeof clearChaosTimers === 'function') clearChaosTimers();
  if (typeof resetScoreTableCache === 'function') resetScoreTableCache();

  const colors = assignRandomColors(state.playerNames.length);
  const classicEq = { diceSkin: 'classic', diceVariant: '', nickEffect: 'default', fxVariant: '', nickEmoji: '', emVariant: '' };

  state.players = state.playerNames.map((name, i) => ({
    name: name.trim() || 'Игрок ' + (i + 1),
    color: colors.at(i),
    equipped: Object.assign({}, classicEq),
    scores: {},
    burnedCats: Array.of(),
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.lastScoredCell = '';
  state.lastMoveCell = '';
  state.lastScoredPlayerIdx = -1;
  state.prevTotals = {};
  resetTurn(5);

  document.getElementById('modal-mode-setup').classList.remove('active');
  document.getElementById('screen-setup').classList.remove('active');
  const gameEl = document.getElementById('screen-game');
  gameEl.classList.toggle('is-physical-mode', state.mode === 'physical');
  gameEl.classList.add('active');
  document.getElementById('btn-reactions-toggle')?.classList.add('hidden');
  document.getElementById('pc-ingame-quests')?.classList.add('hidden');
  document.body.classList.add('in-game-mode');
  window.scrollTo(0, 0);
  renderAll();
  showToast('Первым ходит ' + state.players.at(0).name + '!');
}

function handleRollAction(animate = true) {
  const inBurnPause = Boolean(state.chaosBurnPauseUntil && Date.now() < state.chaosBurnPauseUntil);
  if (!isMyTurn() || state.rollsLeft <= 0 || inBurnPause) return;

  sound.roll();
  state.rollsLeft--;
  state.hasRolledThisTurn = true;

  if (state.mode === 'virtual' || state.mode === 'online') {
    const count = state.dice.length;
    for (let i = 0; i < count; i++) {
      if (!state.held.at(i)) state.dice[i] = Math.floor(Math.random() * 6) + 1;
    }
  }
  checkSpecialCombos();
  renderAll(animate);
  if (state.mode === 'online') broadcastState(animate, '');
}

function shiftDieValue(index, delta) {
  if (state.mode !== 'physical' || !state.hasRolledThisTurn || state.held.at(index)) return;
  sound.tick();
  let next = state.dice.at(index) + delta;
  if (next > 6) next = 1;
  if (next < 1) next = 6;
  state.dice[index] = next;
  state.wobbleDieIndex = index;
  checkSpecialCombos();
  renderDice(false);
  renderScoreTable();
}

function toggleHold(index) {
  const inBurnPause = Boolean(state.chaosBurnPauseUntil && Date.now() < state.chaosBurnPauseUntil);
  if (!isMyTurn() || !state.hasRolledThisTurn || state.rollsLeft === 0 || inBurnPause) return;
  if (typeof hasChaosEvent === 'function' && hasChaosEvent('no_hold')) {
    showToast('🚫 В этом ходу работает ивент «Нет холда»!');
    return;
  }

  sound.hold();
  state.held[index] = !state.held.at(index);
  renderDice(false);
  updateRollControls();
  if (state.mode === 'online') broadcastState(false, '');
}

function selectCategory(categoryId, forceZero = false) {
  const inBurnPause = Boolean(state.chaosBurnPauseUntil && Date.now() < state.chaosBurnPauseUntil);
  if (!isMyTurn() || !state.hasRolledThisTurn || inBurnPause) return;

  const player = state.players.at(state.currentPlayerIndex);
  if (!player.scores) player.scores = {};
  const burned = Array.isArray(player.burnedCats) ? player.burnedCats : Array.of();
  if (typeof player.scores[categoryId] === 'number' || burned.includes(categoryId)) return;

  if (!forceZero && typeof getJokerAllowedCategories === 'function') {
    const allowed = getJokerAllowedCategories(player, state.dice);
    if (allowed && !allowed.includes(categoryId)) {
      showToast('🃏 Правило Джокера: выберите разрешённую ячейку');
      return;
    }
  }

  const isBonusYahtzee = !forceZero && state.jokerRule && calculateScore('yahtzee', state.dice) === 50 && player.scores.yahtzee === 50;
  if (isBonusYahtzee) {
    player.yahtzeeBonus += 100;
  }

  const pts = calculateScore(categoryId, state.dice, forceZero);
  player.scores[categoryId] = pts;

  if (state.mode === 'online' && typeof trackDailyQuestEvent === 'function') {
    if ((categoryId === 'yahtzee' && pts >= 50) || isBonusYahtzee) trackDailyQuestEvent('combo_yahtzee', 1);
    if (categoryId === 'fullHouse' && pts > 0) trackDailyQuestEvent('combo_fullHouse', 1);
    if (categoryId === 'largeStraight' && pts > 0) trackDailyQuestEvent('combo_largeStraight', 1);
    if (categoryId === 'chance' && pts >= 25) trackDailyQuestEvent('chance_25', 1);
  }

  const cellKey = state.currentPlayerIndex + '_' + categoryId;
  state.lastScoredCell = cellKey;
  state.lastMoveCell = cellKey;
  state.lastScoredPlayerIdx = state.currentPlayerIndex;
  sound.score();

  const chaosActive = typeof isChaosGame === 'function' && isChaosGame();
  const shouldBurnAfterTurn = chaosActive && state.round >= 2;

  let nextPlayerIdx = state.currentPlayerIndex;
  let nextRound = state.round;
  if (nextPlayerIdx < state.players.length - 1) {
    nextPlayerIdx++;
  } else {
    nextPlayerIdx = 0;
    nextRound++;
  }

  const maxRounds = typeof getChaosMaxRounds === 'function' ? getChaosMaxRounds() : 13;

  if (shouldBurnAfterTurn && typeof applyChaosBurnStep === 'function') {
    applyChaosBurnStep(state.players);
    state.chaosBurnPauseUntil = Date.now() + 2000;
    if (typeof sound !== 'undefined' && sound.burn) sound.burn();
    state.lastActionId = net.myId + '_' + Date.now();
    renderAll();
    if (state.mode === 'online') broadcastState(false, '🔥 Сгорела 1 случайная ячейка!');

    setTimeout(() => {
      state.chaosBurnPauseUntil = 0;
      finalizeAdvanceTurn(nextPlayerIdx, nextRound, maxRounds, chaosActive);
    }, 2000);
    return;
  }

  finalizeAdvanceTurn(nextPlayerIdx, nextRound, maxRounds, chaosActive);
}

function finalizeAdvanceTurn(nextPlayerIdx, nextRound, maxRounds, chaosActive) {
  state.currentPlayerIndex = nextPlayerIdx;
  state.round = nextRound;

  if (state.round > maxRounds) {
    endGame();
    state.lastActionId = net.myId + '_' + Date.now();
    if (state.mode === 'online') broadcastState(false, 'Партия завершена!');
    return;
  }

  let diceCount = 5;
  if (chaosActive && typeof rollChaosTurnEvents === 'function') {
    const turnRoll = rollChaosTurnEvents(state.round, state.players.at(state.currentPlayerIndex));
    state.chaosEvents = turnRoll.events;
    state.chaosRedCell = turnRoll.redCell;
    state.chaosFlipDeg = turnRoll.flipDeg;
    state.chaosTurnDeadline = Date.now() + 10000;
    state.classicTurnDeadline = 0;
    diceCount = turnRoll.diceCount;
  } else {
    state.chaosEvents = Array.of();
    state.chaosRedCell = '';
    state.chaosFlipDeg = 0;
    state.chaosTurnDeadline = 0;
    const lim = Number(state.turnTimeLimit) || 0;
    state.classicTurnDeadline = (state.mode === 'online' && lim > 0) ? (Date.now() + lim * 1000) : 0;
  }

  resetTurn(diceCount);
  const nextMsg = 'Ход переходит к ' + state.players.at(state.currentPlayerIndex).name;
  renderAll();
  showToast(nextMsg);
  state.lastActionId = net.myId + '_' + Date.now();
  if (state.mode === 'online') broadcastState(false, nextMsg);
}

function buildFinalSummaryTableHtml() {
  const totals = state.players.map(p => getPlayerTotals(p));
  let head = '<tr><th class="col-combo">КОМБИНАЦИЯ</th>';
  state.players.forEach(p => {
    const hex = (p.color && p.color.hex) ? p.color.hex : '#3B82F6';
    head += '<th><span class="player-color-dot" style="background:' + hex + '"></span>' + p.name + '</th>';
  });
  head += '</tr>';

  let body = '';
  CATEGORIES.forEach(cat => {
    body += '<tr><td class="col-combo">' + cat.name + '</td>';
    state.players.forEach(p => {
      const burned = Array.isArray(p.burnedCats) && p.burnedCats.includes(cat.id);
      const val = p.scores ? p.scores[cat.id] : undefined;
      if (burned) body += '<td class="burned-cell">🔥</td>';
      else if (typeof val === 'number') body += '<td class="filled">' + (val === 0 ? '✕' : val) + '</td>';
      else body += '<td>—</td>';
    });
    body += '</tr>';
  });

  body += '<tr class="subtotal-row"><td class="col-combo">Бонус (+35)</td>' + totals.map(t => '<td>' + (t.bonus > 0 ? '+35' : '0') + '</td>').join('') + '</tr>';
  body += '<tr class="subtotal-row"><td class="col-combo">Бонус Яхты</td>' + totals.map(t => '<td>' + (t.yahtzeeBonus > 0 ? '+' + t.yahtzeeBonus : '0') + '</td>').join('') + '</tr>';
  body += '<tr class="total-row"><td class="col-combo">ИТОГО</td>' + totals.map(t => '<td>' + t.grandTotal + '</td>').join('') + '</tr>';

  return '<div class="table-wrapper" style="margin-bottom:14px;max-height:42vh;overflow:auto;border:2px solid var(--border-color);border-radius:16px;"><table class="score-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
}

function endGame() {
  if (typeof clearChaosTimers === 'function') clearChaosTimers();
  sound.win();
  renderScoreTable();

  const sorted = Array.of(...state.players)
    .map(p => ({
      name: p.name,
      peerId: p.peerId || '',
      total: getPlayerTotals(p).grandTotal
    }))
    .sort((a, b) => b.total - a.total);

  let currentRank = 1;
  sorted.forEach((item, idx) => {
    if (idx > 0 && item.total < sorted.at(idx - 1).total) currentRank = idx + 1;
    item.rank = currentRank;
  });

  const box = document.getElementById('leaderboard');
  box.innerHTML = '';
  sorted.forEach((p) => {
    const row = document.createElement('div');
    row.className = p.rank === 1 ? 'leader-row winner' : 'leader-row';
    const left = document.createElement('span');
    left.textContent = (p.rank === 1 ? '👑 ' : p.rank + '. ') + p.name;
    const right = document.createElement('strong');
    right.textContent = p.total + ' очк.';
    row.append(left, right);
    box.appendChild(row);
  });

  const finalTableWrap = document.getElementById('gameover-final-table');
  if (finalTableWrap) {
    finalTableWrap.innerHTML = buildFinalSummaryTableHtml();
  }

  document.getElementById('modal-gameover').classList.add('active');
  if (typeof grantOnlineMatchRewards === 'function') {
    grantOnlineMatchRewards(sorted).then(() => {
      if (typeof grantChaosDailyBonusIfEligible === 'function') {
        grantChaosDailyBonusIfEligible(document.getElementById('match-rewards-box'));
      }
    });
  }

  const btnAgain = document.getElementById('btn-play-again');
  if (btnAgain) {
    btnAgain.disabled = false;
    btnAgain.textContent = state.mode === 'online'
      ? 'СЫГРАТЬ ЕЩЁ РАЗ (0/' + state.players.length + ')'
      : 'СЫГРАТЬ ЕЩЁ РАЗ';
  }
}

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
    if (typeof renderProfileUI === 'function') renderProfileUI();
  } else {
    renderPlayersSetup();
  }
  document.getElementById('modal-mode-setup').classList.add('active');
}

