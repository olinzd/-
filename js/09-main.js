function applyThemeName(themeName) {
  const theme = THEMES.includes(themeName) ? themeName : 'dark';
  state.themeIndex = THEMES.indexOf(theme);
  document.documentElement.setAttribute('data-theme', theme);
  if (typeof syncScene3DTheme === 'function') syncScene3DTheme();
  if (typeof syncHubScene3DTheme === 'function') syncHubScene3DTheme();
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(document);
  document.querySelectorAll('.theme-opt-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.themeVal === theme);
  });
  try { localStorage.setItem('yacht_theme', theme); } catch (e) {}
}

function initSettings() {
  try {
    applyThemeName(localStorage.getItem('yacht_theme') || 'dark');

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

function openRulesModal() {
  switchRulesSlide(0);
  document.getElementById('modal-rules')?.classList.add('active');
}

function resetLocalMatchState() {
  state.players = Array.of();
  state.prevTotals = {};
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.dice = Array.of(1, 2, 3, 4, 5);
  state.held = Array.of(false, false, false, false, false);
  state.rollsLeft = 3;
  state.hasRolledThisTurn = false;
  state.highlightedIndices = Array.of();
  state.previewIndices = Array.of();
  state.lastScoredCell = '';
  state.lastMoveCell = '';
  state.lastScoredPlayerIdx = -1;
  state.chaosEvents = Array.of();
  state.chaosRedCell = '';
  state.chaosFlipDeg = 0;
  state.chaosTurnDeadline = 0;
  state.chaosBurnPauseUntil = 0;
  if (typeof resetScoreTableCache === 'function') resetScoreTableCache();
  const tbody = document.getElementById('score-tbody');
  const thead = document.getElementById('score-thead');
  if (tbody) tbody.innerHTML = '';
  if (thead) thead.innerHTML = '';
}

function exitToMainMenu() {
  leaveOnlineRoom();
  resetLocalMatchState();
  document.getElementById('modal-gameover')?.classList.remove('active');
  document.getElementById('chaos-intro-banner')?.classList.add('hidden');
  document.getElementById('chaos-burn-overlay')?.classList.add('hidden');
  const gameEl = document.getElementById('screen-game');
  gameEl?.classList.remove('active', 'is-physical-mode');
  document.getElementById('screen-setup')?.classList.add('active');
  document.body.classList.remove('in-game-mode', 'chaos-intro-active');
  if (typeof renderProfileActiveGames === 'function') renderProfileActiveGames();
  switchHubTab('play');
}

function bindBackdropClose() {
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target !== backdrop) return;
      if (backdrop.dataset.locked === 'true') return;
      if (backdrop.id === 'modal-gameover') return;
      if (backdrop.id === 'modal-case' && typeof isCaseSpinning !== 'undefined' && isCaseSpinning) return;
      if (backdrop.id === 'modal-mode-setup') {
        leaveOnlineRoom();
        if (typeof renderProfileActiveGames === 'function') renderProfileActiveGames();
      }
      if (backdrop.id === 'modal-invite-friends' && typeof socialState !== 'undefined') socialState.inviteModalOpen = false;
      if (backdrop.id === 'modal-friends' && typeof socialState !== 'undefined') socialState.friendsModalOpen = false;
      if (backdrop.id === 'modal-trade' && typeof tradeState !== 'undefined') tradeState.modalOpen = false;
      backdrop.classList.remove('active');
    });
  });
}

function bindEvents() {
  const on = (id, ev, fn) => {
    const el = document.getElementById(id);
    if (el && typeof fn === 'function') el.addEventListener(ev, fn);
  };

  bindBackdropClose();

  document.querySelectorAll('[data-nav-tab]').forEach(el => {
    el.addEventListener('click', () => {
      const targetTab = el.dataset.navTab;
      if (targetTab === 'shop' && !isUserLoggedIn()) {
        showToast('🔒 Войдите через Google, чтобы открыть Магазин');
        switchHubTab('profile');
        return;
      }
      if (document.getElementById('screen-game')?.classList.contains('active')) {
        leaveOnlineRoom();
        resetLocalMatchState();
        const gameEl = document.getElementById('screen-game');
        gameEl?.classList.remove('active', 'is-physical-mode');
        document.getElementById('screen-setup')?.classList.add('active');
        document.body.classList.remove('in-game-mode', 'chaos-intro-active');
        if (typeof renderProfileActiveGames === 'function') renderProfileActiveGames();
      }
      switchHubTab(targetTab);
    });
  });

  document.querySelectorAll('.mode-tile').forEach(tile => {
    tile.addEventListener('click', () => openModeSetup(tile.dataset.mode));
  });
  on('btn-close-setup', 'click', () => {
    leaveOnlineRoom();
    document.getElementById('modal-mode-setup')?.classList.remove('active');
    if (typeof renderProfileActiveGames === 'function') renderProfileActiveGames();
  });
  on('btn-close-player-profile', 'click', () => document.getElementById('modal-player-profile')?.classList.remove('active'));
  on('btn-close-news-detail', 'click', () => document.getElementById('modal-news-detail')?.classList.remove('active'));
  on('btn-close-trade', 'click', () => {
    if (typeof tradeState !== 'undefined') tradeState.modalOpen = false;
    document.getElementById('modal-trade')?.classList.remove('active');
  });
  on('btn-close-case-luck', 'click', () => document.getElementById('modal-case-luck')?.classList.remove('active'));
  on('btn-close-inventory', 'click', () => document.getElementById('modal-inventory')?.classList.remove('active'));

  on('btn-open-scene-preview', 'click', () => {
    if (typeof enterScenePreviewMode === 'function') enterScenePreviewMode();
  });
  on('btn-preview-exit', 'click', () => {
    if (typeof exitScenePreviewMode === 'function') exitScenePreviewMode();
  });
  on('btn-preview-roll', 'click', () => {
    if (typeof rollScenePreviewDice === 'function') rollScenePreviewDice();
  });
  on('btn-preview-customize', 'click', () => {
    if (typeof openEquipPicker === 'function') openEquipPicker('diceSkin');
  });

  document.querySelectorAll('[data-inv-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeof openEquipPicker === 'function') openEquipPicker(btn.dataset.invTab);
    });
  });

  document.querySelectorAll('[data-room-variant]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeof setOnlineRoomVariant === 'function') setOnlineRoomVariant(btn.dataset.roomVariant);
    });
  });
  document.querySelectorAll('[data-room-joker]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeof setOnlineRoomJoker === 'function') setOnlineRoomJoker(btn.dataset.roomJoker === '1');
    });
  });
  document.querySelectorAll('[data-room-time]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeof setOnlineRoomTurnTime === 'function') setOnlineRoomTurnTime(Number(btn.dataset.roomTime));
    });
  });
  on('btn-chaos-skip-intro', 'click', () => {
    if (typeof voteSkipChaosIntro === 'function') voteSkipChaosIntro();
  });

  Array.of('btn-pc-trades', 'btn-profile-open-trades', 'btn-mob-hub-trades').forEach(id => {
    on(id, 'click', () => { if (typeof openTradesModal === 'function') openTradesModal(); });
  });

  Array.of('btn-pc-friends', 'btn-profile-open-friends', 'btn-mob-game-friends', 'btn-mob-hub-friends').forEach(id => {
    on(id, 'click', () => { if (typeof openFriendsModal === 'function') openFriendsModal('list'); });
  });
  on('btn-close-friends', 'click', () => {
    if (typeof socialState !== 'undefined') socialState.friendsModalOpen = false;
    document.getElementById('modal-friends')?.classList.remove('active');
  });
  document.querySelectorAll('[data-friends-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeof switchFriendsModalTab === 'function') switchFriendsModalTab(btn.dataset.friendsTab);
    });
  });

  on('btn-add-friend-id', 'click', () => {
    const inp = document.getElementById('inp-friend-code');
    if (inp && typeof sendFriendRequestByCode === 'function') { sendFriendRequestByCode(inp.value); inp.value = ''; }
  });
  on('inp-friend-code', 'keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btn-add-friend-id')?.click(); }
  });
  on('btn-paste-friend-id', 'click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      const inp = document.getElementById('inp-friend-code');
      if (inp && text) inp.value = text.trim().toUpperCase().slice(0, 6);
    } catch (e) { showToast('Не удалось прочитать буфер обмена'); }
  });
  on('btn-invite-friends-open', 'click', () => { if (typeof openInviteFriendsModal === 'function') openInviteFriendsModal(); });
  on('btn-close-invite-friends', 'click', () => {
    if (typeof socialState !== 'undefined') socialState.inviteModalOpen = false;
    document.getElementById('modal-invite-friends')?.classList.remove('active');
  });

  on('btn-accept-room-invite', 'click', () => {
    document.getElementById('modal-room-invite')?.classList.remove('active');
    const inv = typeof socialState !== 'undefined' ? socialState.pendingInvite : null;
    if (inv && inv.code) { openModeSetup('online'); joinOnlineRoom(inv.code); }
  });
  on('btn-decline-room-invite', 'click', () => document.getElementById('modal-room-invite')?.classList.remove('active'));

  document.querySelectorAll('.news-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => { if (typeof renderNewsFeed === 'function') renderNewsFeed(btn.dataset.newsCat); });
  });

  on('btn-copy-my-id', 'click', () => {
    const code = isUserLoggedIn() ? (authState.profile.friendCode || '') : '';
    if (!code) return;
    navigator.clipboard?.writeText(code);
    showToast('Ваш ID ' + code + ' скопирован!');
  });

  on('btn-add-player', 'click', () => {
    if (state.playerNames.length >= 8) { showToast('Максимум 8 игроков'); return; }
    state.playerNames.push('Игрок ' + (state.playerNames.length + 1));
    renderPlayersSetup();
  });
  on('btn-start-game', 'click', startGame);
  on('btn-roll', 'click', () => handleRollAction(true));
  on('btn-mob-game-back', 'click', exitToMainMenu);
  on('btn-pc-game-exit', 'click', exitToMainMenu);

  const reactToggle = document.getElementById('btn-reactions-toggle');
  const reactPopover = document.getElementById('reactions-popover');
  if (reactToggle && reactPopover) {
    reactToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!state.reactionCooldown) reactPopover.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!reactPopover.contains(e.target) && e.target !== reactToggle) reactPopover.classList.add('hidden');
    });
  }
  on('btn-choose-create', 'click', createOnlineRoom);
  on('btn-choose-join', 'click', () => {
    document.getElementById('online-choice-step')?.classList.add('hidden');
    document.getElementById('online-join-step')?.classList.remove('hidden');
  });
  on('btn-back-online-choice', 'click', () => {
    document.getElementById('online-join-step')?.classList.add('hidden');
    document.getElementById('online-choice-step')?.classList.remove('hidden');
  });

  on('btn-join-room', 'click', () => joinOnlineRoom());
  on('room-code-input', 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); joinOnlineRoom(); } });
  on('profile-nickname-input', 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveProfileNickname(); } });
  on('btn-start-online', 'click', startOnlineGame);
  on('btn-copy-code', 'click', () => { navigator.clipboard?.writeText(net.roomCode); showToast('Код комнаты ' + net.roomCode + ' скопирован!'); });
  on('btn-copy-link', 'click', () => {
    const shareUrl = location.origin + location.pathname + '?room=' + net.roomCode;
    navigator.clipboard?.writeText(shareUrl);
    showToast('Ссылка на комнату ' + net.roomCode + ' скопирована!');
  });

  on('btn-google-login', 'click', loginWithGoogle);
  on('btn-google-logout', 'click', logoutGoogle);
  on('btn-edit-nickname', 'click', () => toggleNicknameEdit(true));
  on('btn-save-nickname', 'click', saveProfileNickname);

  Array.of('btn-pc-settings', 'btn-mob-settings', 'btn-mob-game-settings', 'btn-guest-settings').forEach(id => {
    on(id, 'click', () => document.getElementById('modal-settings')?.classList.add('active'));
  });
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

  Array.of('btn-rules', 'btn-pc-rules', 'btn-game-rules').forEach(id => on(id, 'click', openRulesModal));
  on('btn-close-rules', 'click', () => document.getElementById('modal-rules')?.classList.remove('active'));
  document.querySelectorAll('.rules-slider-btn').forEach(btn => {
    btn.addEventListener('click', () => switchRulesSlide(btn.dataset.rulesSlide));
  });

  on('btn-buy-case-1', 'click', openCaseModal);
  on('btn-close-case', 'click', () => document.getElementById('modal-case')?.classList.remove('active'));
  on('btn-spin-case', 'click', () => spinStarterCase(null));
  on('btn-open-luck-picker', 'click', () => { if (typeof openCaseLuckModal === 'function') openCaseLuckModal(); });
  on('profile-dice-preview', 'click', rollProfilePreviewDie);
  document.getElementById('case-result-overlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'case-result-overlay') e.currentTarget.classList.add('hidden');
  });
  document.querySelectorAll('.picker-sort-btn[data-sort]').forEach(btn => {
    btn.addEventListener('click', () => { currentPickerSort = btn.dataset.sort; renderEquipPickerItems(); });
  });
  document.querySelectorAll('.hotbar-slot').forEach(btn => {
    btn.addEventListener('click', () => openEquipPicker(btn.dataset.slot));
  });
  on('btn-filter-special', 'click', (e) => {
    filterSpecialOnly = !filterSpecialOnly;
    e.currentTarget.classList.toggle('active', filterSpecialOnly);
    renderEquipPickerItems();
  });

  on('btn-play-again', 'click', () => {
    if (state.mode === 'online') voteForRematch();
    else { document.getElementById('modal-gameover')?.classList.remove('active'); startGame(); }
  });
  on('btn-to-menu', 'click', exitToMainMenu);

  window.addEventListener('resize', () => {
    if (document.getElementById('screen-game')?.classList.contains('active')) {
      renderScoreTable();
      if (typeof renderInGameQuestsPC === 'function') renderInGameQuestsPC();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSettings();
  renderVisualRules();
  renderReactionsGrid();
  if (typeof renderNewsFeed === 'function') renderNewsFeed();
  if (typeof initHubScene3D === 'function') initHubScene3D();
  bindEvents();
  switchHubTab('play');

  const matchRoom = window.location.search.match(/[?&]room=(\d{4})/);
  const autoRoom = matchRoom ? matchRoom.at(1) : null;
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

