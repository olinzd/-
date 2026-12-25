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
  const myEq = (typeof authState !== 'undefined' && authState.profile && authState.profile.equipped)
    ? authState.profile.equipped
    : { diceSkin: 'classic', nickEffect: 'default', nickEmoji: '' };

  state.players = state.playerNames.map((name, i) => ({
    name: name.trim() || 'Игрок ' + (i + 1),
    color: colors[i],
    equipped: i === 0 ? Object.assign({}, myEq) : { diceSkin: 'classic', nickEffect: 'default', nickEmoji: '' },
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.lastScoredCell = '';
  state.prevTotals = {};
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
    .map(p => ({
      name: p.name,
      peerId: p.peerId || '',
      equipped: p.equipped || { nickEmoji: '' },
      total: getPlayerTotals(p).grandTotal
    }))
    .sort((a, b) => b.total - a.total);

  let currentRank = 1;
  sorted.forEach((item, idx) => {
    if (idx > 0 && item.total < sorted[idx - 1].total) {
      currentRank = idx + 1;
    }
    item.rank = currentRank;
  });

  const box = document.getElementById('leaderboard');
  box.innerHTML = '';
  sorted.forEach((p) => {
    const row = document.createElement('div');
    row.className = p.rank === 1 ? 'leader-row winner' : 'leader-row';
    const left = document.createElement('span');
    const emojiStr = (p.equipped && p.equipped.nickEmoji) ? (p.equipped.nickEmoji + ' ') : '';
    left.textContent = (p.rank === 1 ? '👑 ' : p.rank + '. ') + emojiStr + p.name;
    const right = document.createElement('strong');
    right.textContent = p.total + ' очк.';
    row.append(left, right);
    box.appendChild(row);
  });

  document.getElementById('modal-gameover').classList.add('active');

  if (typeof grantOnlineMatchRewards === 'function') {
    grantOnlineMatchRewards(sorted);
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
  const on = (id, ev, fn) => {
    const el = document.getElementById(id);
    if (el && typeof fn === 'function') el.addEventListener(ev, fn);
  };

  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setMobileModeIndex(Number(btn.dataset.index)));
  });

  document.querySelectorAll('.mode-tile').forEach(tile => {
    tile.addEventListener('click', () => openModeSetup(tile.dataset.mode));
  });

  on('btn-close-setup', 'click', () => {
    if (typeof leaveOnlineRoom === 'function') leaveOnlineRoom();
    document.getElementById('modal-mode-setup')?.classList.remove('active');
  });
  on('btn-add-player', 'click', () => {
    if (state.playerNames.length >= 8) { showToast('Максимум 8 игроков'); return; }
    state.playerNames.push('Игрок ' + (state.playerNames.length + 1));
    renderPlayersSetup();
  });
  on('btn-start-game', 'click', startGame);
  on('btn-roll', 'click', () => handleRollAction(true));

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
  on('btn-choose-create', 'click', () => typeof createOnlineRoom === 'function' && createOnlineRoom());
  on('btn-choose-join', 'click', () => {
    document.getElementById('online-choice-step')?.classList.add('hidden');
    document.getElementById('online-join-step')?.classList.remove('hidden');
  });
  on('btn-back-online-choice', 'click', () => {
    document.getElementById('online-join-step')?.classList.add('hidden');
    document.getElementById('online-choice-step')?.classList.remove('hidden');
  });
  on('btn-join-room', 'click', () => typeof joinOnlineRoom === 'function' && joinOnlineRoom());
  on('btn-start-online', 'click', () => typeof startOnlineGame === 'function' && startOnlineGame());
  on('btn-copy-link', 'click', () => {
    const shareUrl = location.origin + location.pathname + '?room=' + net.roomCode;
    navigator.clipboard?.writeText(shareUrl);
    showToast('Ссылка на комнату ' + net.roomCode + ' скопирована!');
  });

  on('btn-profile', 'click', () => {
    if (typeof authState !== 'undefined' && authState.user && authState.profile) {
      if (typeof toggleNicknameEdit === 'function') toggleNicknameEdit(false);
      if (typeof renderProfileUI === 'function') renderProfileUI();
      if (typeof updateHotbarLabels === 'function') updateHotbarLabels();
      document.getElementById('hotbar-picker-popover')?.classList.add('hidden');
      document.getElementById('modal-profile')?.classList.add('active');
    } else {
      document.getElementById('modal-login')?.classList.add('active');
    }
  });
  on('btn-close-login', 'click', () => document.getElementById('modal-login')?.classList.remove('active'));
  on('btn-close-profile', 'click', () => document.getElementById('modal-profile')?.classList.remove('active'));
  on('btn-google-login', 'click', () => typeof loginWithGoogle === 'function' && loginWithGoogle());
  on('btn-google-logout', 'click', () => typeof logoutGoogle === 'function' && logoutGoogle());
  on('btn-edit-nickname', 'click', () => typeof toggleNicknameEdit === 'function' && toggleNicknameEdit(true));
  on('btn-save-nickname', 'click', () => typeof saveProfileNickname === 'function' && saveProfileNickname());

  on('btn-buy-case-1', 'click', () => typeof openCaseModal === 'function' && openCaseModal());
  on('btn-close-case', 'click', () => document.getElementById('modal-case')?.classList.remove('active'));
  on('btn-spin-case', 'click', () => typeof spinStarterCase === 'function' && spinStarterCase());
  on('btn-close-picker', 'click', () => document.getElementById('hotbar-picker-popover')?.classList.add('hidden'));

  document.querySelectorAll('.hotbar-slot').forEach(slotBtn => {
    slotBtn.addEventListener('click', () => {
      if (typeof openEquipPicker === 'function') openEquipPicker(slotBtn.dataset.slot);
    });
  });

  on('btn-settings', 'click', () => document.getElementById('modal-settings')?.classList.add('active'));
  on('btn-close-settings', 'click', () => document.getElementById('modal-settings')?.classList.remove('active'));
  document.querySelectorAll('.theme-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => applyThemeName(btn.dataset.themeVal));
  });
  on('range-volume', 'input', (e) => {
    const val = Number(e.target.value);
    sound.setVolume(val / 100);
    document.getElementById('volume-percent-label').textContent = val + '%';
    try { localStorage.setItem('yacht_vol', String(val)); } catch (err) {}
  });
  on('toggle-sound', 'change', (e) => {
    sound.enabled = e.target.checked;
    sound.setVolume(sound.volume);
    try { localStorage.setItem('yacht_sound', sound.enabled ? '1' : '0'); } catch (err) {}
  });
  on('toggle-haptics', 'change', (e) => {
    sound.haptics = e.target.checked;
    if (sound.haptics) sound.vibrate(25);
    try { localStorage.setItem('yacht_haptics', sound.haptics ? '1' : '0'); } catch (err) {}
  });
  on('toggle-hints', 'change', (e) => {
    state.showHints = e.target.checked;
    if (document.getElementById('screen-game')?.classList.contains('active')) renderScoreTable();
    try { localStorage.setItem('yacht_hints', state.showHints ? '1' : '0'); } catch (err) {}
  });

  on('btn-rules', 'click', () => document.getElementById('modal-rules')?.classList.add('active'));
  on('btn-close-rules', 'click', () => document.getElementById('modal-rules')?.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab)?.classList.add('active');
    });
  });

  on('btn-play-again', 'click', () => {
    if (state.mode === 'online' && typeof voteForRematch === 'function') {
      voteForRematch();
    } else {
      document.getElementById('modal-gameover')?.classList.remove('active');
      startGame();
    }
  });
  on('btn-to-menu', 'click', () => {
    if (typeof leaveOnlineRoom === 'function') leaveOnlineRoom();
    document.getElementById('modal-gameover')?.classList.remove('active');
    document.getElementById('screen-game')?.classList.remove('active');
    document.getElementById('screen-setup')?.classList.add('active');
  });

  window.addEventListener('resize', () => {
    if (document.getElementById('screen-game')?.classList.contains('active')) renderScoreTable();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSettings();
  renderVisualRules();
  renderReactionsGrid();
  bindEvents();
  setMobileModeIndex(0);

  const searchStr = window.location.search;
  const matchRoom = searchStr.match(/[?&]room=(\d{4})/);
  const autoRoom = matchRoom ? matchRoom[1] : null;
  let savedSession = null;
  try { savedSession = JSON.parse(sessionStorage.getItem('yacht_reconnect') || 'null'); } catch (e) {}

  if (savedSession && savedSession.code && savedSession.name) {
    openModeSetup('online');
    document.getElementById('online-my-name').value = savedSession.name;
    document.getElementById('room-code-input').value = savedSession.code;
    joinOnlineRoom(savedSession.code, savedSession.name);
  } else if (autoRoom) {
    openModeSetup('online');
    document.getElementById('online-choice-step').classList.add('hidden');
    document.getElementById('online-join-step').classList.remove('hidden');
    document.getElementById('room-code-input').value = autoRoom;
  }
});
