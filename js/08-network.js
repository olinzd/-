const net = {
  roomRef: null,
  roomCode: '',
  myId: '',
  isHost: false,
  restarting: false,
  lastToast: '',
  lastGameId: '',
  lastWasMyTurn: false,
  lastReactionId: '',
  lastAnimKey: '',
  lastBurnKey: '',
  graceTimer: null
};

const ROOM_TTL_MS = 30 * 60 * 1000;
const DISCONNECT_GRACE_MS = 45 * 1000;

function syncMyActiveRoomRecord(code, status = 'lobby', memberIds = null) {
  if (!isUserLoggedIn()) return;
  const uid = authState.user.uid;
  const userRef = rtdb.ref('users/' + uid);
  if (!code) {
    userRef.child('activeRoom').remove().catch(() => {});
    if (net.roomCode) {
      userRef.child('activeRooms/' + net.roomCode).remove().catch(() => {});
    }
    return;
  }
  const payload = {
    code: String(code),
    status: status || 'lobby',
    memberIds: Array.isArray(memberIds) ? memberIds : Array.of(uid),
    updatedAt: Date.now()
  };
  userRef.child('activeRoom').set(payload).catch(() => {});
  userRef.child('activeRooms/' + code).set(payload).catch(() => {});
}

function removeMyActiveRoomRecord(code) {
  if (!isUserLoggedIn() || !code) return;
  const uid = authState.user.uid;
  const userRef = rtdb.ref('users/' + uid);
  userRef.child('activeRooms/' + code).remove().catch(() => {});
  if (authState.profile && authState.profile.activeRoom && authState.profile.activeRoom.code === String(code)) {
    userRef.child('activeRoom').remove().catch(() => {});
  }
}

function getMyOnlineEquipped() {
  if (isUserLoggedIn()) {
    const p = authState.profile;
    const eq = p.equipped || {};
    const vars = p.specialVariants || {};
    const getVar = (key) => {
      if (!key || !key.endsWith('__special')) return '';
      return vars[key.split('__').at(0)] || '';
    };
    return {
      diceSkin: eq.diceSkin || 'classic',
      diceVariant: getVar(eq.diceSkin),
      nickEffect: eq.nickEffect || eq.nickBg || 'default',
      fxVariant: getVar(eq.nickEffect || eq.nickBg),
      nickEmoji: eq.nickEmoji || '',
      emVariant: getVar(eq.nickEmoji)
    };
  }
  return { diceSkin: 'classic', diceVariant: '', nickEffect: 'default', fxVariant: '', nickEmoji: '', emVariant: '' };
}

function getMyPublicStats() {
  if (!isUserLoggedIn() || !authState.profile) return null;
  const p = authState.profile;
  return {
    xp: p.xp || 0,
    gamesPlayed: p.gamesPlayed || 0,
    wins: p.wins || 0,
    yahtzees: p.yahtzees || 0,
    highScore: p.highScore || 0
  };
}

function isMemberActive(m, now = Date.now()) {
  if (!m) return false;
  if (!m.disconnectedAt) return true;
  return (now - Number(m.disconnectedAt)) < DISCONNECT_GRACE_MS;
}

function pickNextHostId(membersMap, excludeId = '') {
  const now = Date.now();
  const active = Object.values(membersMap || {})
    .filter(m => m && m.id !== excludeId && isMemberActive(m, now))
    .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  return active.length > 0 ? active.at(0).id : '';
}

async function cleanupStaleRooms() {
  try {
    const snap = await rtdb.ref('rooms').get();
    if (!snap.exists()) return;
    const now = Date.now();
    const updates = {};
    snap.forEach(child => {
      const val = child.val() || {};
      const lastActive = val.updatedAt || val.createdAt || 0;
      const members = Object.values(val.members || {});
      const activeCount = members.filter(m => isMemberActive(m, now)).length;
      if (activeCount === 0 || (lastActive > 0 && (now - lastActive) > ROOM_TTL_MS)) {
        updates[child.key] = null;
      }
    });
    if (Object.keys(updates).length > 0) await rtdb.ref('rooms').update(updates);
  } catch (e) {}
}

function getMyOnlineName() {
  if (isUserLoggedIn()) {
    return (authState.profile.nickname || authState.user.displayName || 'Игрок').trim().slice(0, 16) || 'Игрок';
  }
  const inp = document.getElementById('online-my-name');
  return (inp ? inp.value : '').trim().slice(0, 16) || 'Игрок';
}

function generateRoomCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

async function findAvailableRoomCode() {
  for (let attempt = 0; attempt < 15; attempt++) {
    const candidate = generateRoomCode();
    const snap = await rtdb.ref('rooms/' + candidate).get();
    if (!snap.exists()) return candidate;
  }
  return generateRoomCode();
}

function setupMemberPresence(roomRef, myId) {
  const discRef = roomRef.child('members/' + myId + '/disconnectedAt');
  discRef.set(null).catch(() => {});
  discRef.onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
  if (isUserLoggedIn()) {
    rtdb.ref('users/' + authState.user.uid + '/activeRoom').onDisconnect().remove();
  }
}

async function setOnlineRoomVariant(variant) {
  if (!net.isHost || !net.roomCode) return;
  const clean = variant === 'chaos' ? 'chaos' : 'classic';
  await rtdb.ref('rooms/' + net.roomCode + '/gameVariant').set(clean).catch(() => {});
}

async function setOnlineRoomJoker(enabled) {
  if (!net.isHost || !net.roomCode) return;
  await rtdb.ref('rooms/' + net.roomCode + '/jokerRule').set(Boolean(enabled)).catch(() => {});
}

async function setOnlineRoomTurnTime(secVal) {
  if (!net.isHost || !net.roomCode) return;
  const allowed = Array.of(0, 30, 60);
  const num = allowed.includes(Number(secVal)) ? Number(secVal) : 60;
  await rtdb.ref('rooms/' + net.roomCode + '/turnTimeLimit').set(num).catch(() => {});
}

function renderLobbyMembers(membersMap, hostId, roomData = {}) {
  const list = document.getElementById('lobby-players-list');
  const countEl = document.getElementById('lobby-count');
  const btnStart = document.getElementById('btn-start-online');
  const btnInvFriends = document.getElementById('btn-invite-friends-open');
  const waitText = document.getElementById('lobby-wait-text');
  const variantBar = document.getElementById('online-variant-bar');
  const variantPill = document.getElementById('online-variant-pill');
  const classicOpts = document.getElementById('online-classic-options');
  const guestSummary = document.getElementById('online-variant-guest-badge');
  if (!list) return;

  state.gameVariant = roomData.gameVariant === 'chaos' ? 'chaos' : 'classic';
  state.jokerRule = roomData.jokerRule !== false;
  state.turnTimeLimit = typeof roomData.turnTimeLimit === 'number' ? roomData.turnTimeLimit : 60;

  if (variantBar) {
    variantBar.classList.toggle('hidden', !net.isHost);
    const isChaos = state.gameVariant === 'chaos';
    if (variantPill) variantPill.style.transform = isChaos ? 'translateX(100%)' : 'translateX(0%)';
    variantBar.querySelectorAll('[data-room-variant]').forEach(b => {
      b.classList.toggle('active', b.dataset.roomVariant === state.gameVariant);
    });
  }

  if (classicOpts) {
    classicOpts.classList.toggle('hidden', !net.isHost || state.gameVariant === 'chaos');
    const jokerPill = document.getElementById('online-joker-pill');
    if (jokerPill) jokerPill.style.transform = state.jokerRule ? 'translateX(0%)' : 'translateX(100%)';
    classicOpts.querySelectorAll('[data-room-joker]').forEach(b => {
      b.classList.toggle('active', (b.dataset.roomJoker === '1') === state.jokerRule);
    });

    const timeOrder = Array.of(30, 60, 0);
    const tIdx = Math.max(0, timeOrder.indexOf(state.turnTimeLimit));
    const timePill = document.getElementById('online-time-pill');
    if (timePill) timePill.style.transform = 'translateX(' + (tIdx * 100) + '%)';
    classicOpts.querySelectorAll('[data-room-time]').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.roomTime) === state.turnTimeLimit);
    });
  }

  if (guestSummary) {
    guestSummary.classList.toggle('hidden', net.isHost);
    if (state.gameVariant === 'chaos') {
      guestSummary.textContent = '🌀 РЕЖИМ: ХАОС (7 раундов • 10с)';
    } else {
      const tStr = state.turnTimeLimit > 0 ? (state.turnTimeLimit + 'с') : 'без таймера';
      const jStr = state.jokerRule ? 'Джокер ВКЛ' : 'Джокер ВЫКЛ';
      guestSummary.textContent = '🎲 КЛАССИКА • ' + jStr + ' • ' + tStr;
    }
  }

  if (btnInvFriends) btnInvFriends.classList.toggle('hidden', !isUserLoggedIn());

  const now = Date.now();
  const entries = Object.values(membersMap || {})
    .filter(m => isMemberActive(m, now))
    .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));

  if (countEl) countEl.textContent = entries.length;
  list.innerHTML = '';

  entries.forEach(m => {
    const row = document.createElement('div');
    row.className = 'lobby-member';
    const left = document.createElement('span');
    left.textContent = (m.id === hostId ? '👑 ' : '🎲 ') + m.name + (m.disconnectedAt ? ' (свернул...)' : '');
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = m.id === net.myId ? 'ВЫ' : (m.id === hostId ? 'ХОСТ' : 'ГОТОВ');
    row.append(left, badge);
    list.appendChild(row);
  });

  if (btnStart && waitText) {
    if (net.isHost) {
      btnStart.classList.remove('hidden');
      btnStart.disabled = entries.length < 2;
      waitText.textContent = entries.length < 2 ? 'Ждём хотя бы ещё одного игрока...' : 'Все готовы! Можно начинать.';
    } else {
      btnStart.classList.add('hidden');
      waitText.textContent = 'Ожидаем, пока хост начнёт игру...';
    }
  }
}

async function createOnlineRoom() {
  cleanupStaleRooms();
  const myName = getMyOnlineName();
  const code = await findAvailableRoomCode();
  const myId = isUserLoggedIn() ? authState.user.uid : ('guest_' + Math.random().toString(36).slice(2, 9));

  net.roomCode = code;
  net.myId = myId;
  net.isHost = true;
  net.lastGameId = '';
  net.lastWasMyTurn = false;
  net.lastReactionId = '';
  net.lastAnimKey = '';
  net.lastBurnKey = '';
  state.lastActionId = '';
  state.gameVariant = 'classic';
  state.jokerRule = true;
  state.turnTimeLimit = 60;

  const roomRef = rtdb.ref('rooms/' + code);
  await roomRef.set({
    code, hostId: myId, status: 'lobby', gameVariant: 'classic', jokerRule: true, turnTimeLimit: 60,
    createdAt: firebase.database.ServerValue.TIMESTAMP,
    updatedAt: firebase.database.ServerValue.TIMESTAMP,
    members: { [myId]: { id: myId, name: myName, equipped: getMyOnlineEquipped(), stats: getMyPublicStats(), joinedAt: Date.now(), disconnectedAt: null } }
  });

  setupMemberPresence(roomRef, myId);
  syncMyActiveRoomRecord(code, 'lobby', Array.of(myId));
  try { sessionStorage.setItem('yacht_reconnect', JSON.stringify({ code, name: myName })); } catch (e) {}

  document.getElementById('online-choice-step')?.classList.add('hidden');
  document.getElementById('online-lobby')?.classList.remove('hidden');
  document.getElementById('lobby-room-code').textContent = code;
  subscribeToRoom(code);
}

async function joinOnlineRoom(forcedCode, forcedName) {
  cleanupStaleRooms();
  const rawCode = (forcedCode || document.getElementById('room-code-input')?.value || '').trim();
  if (!/^\d{4}$/.test(rawCode)) { showToast('Введите 4-значный код комнаты'); return; }

  const roomRef = rtdb.ref('rooms/' + rawCode);
  const snap = await roomRef.get();
  if (!snap.exists()) {
    removeMyActiveRoomRecord(rawCode);
    showToast('Комната ' + rawCode + ' не найдена');
    return;
  }

  const roomData = snap.val();
  const members = roomData.members || {};
  const myName = forcedName || getMyOnlineName();
  const myId = isUserLoggedIn() ? authState.user.uid : ('guest_' + Math.random().toString(36).slice(2, 9));

  const gsPlayers = (roomData.gameState && Array.isArray(roomData.gameState.players)) ? roomData.gameState.players : Array.of();
  const wasInStartedGame = (roomData.status === 'playing' || roomData.status === 'chaos_intro') && gsPlayers.some(p => p && p.peerId === myId);

  if ((roomData.status === 'playing' || roomData.status === 'chaos_intro') && !wasInStartedGame) {
    showToast('Партия в комнате ' + rawCode + ' уже идёт');
    return;
  }
  if (!members[myId] && !wasInStartedGame && Object.keys(members).length >= 8) {
    showToast('В комнате уже максимум 8 игроков');
    return;
  }

  net.roomCode = rawCode;
  net.myId = myId;
  net.isHost = roomData.hostId === myId;
  net.lastGameId = '';
  net.lastWasMyTurn = false;
  net.lastReactionId = '';
  net.lastAnimKey = '';
  net.lastBurnKey = '';
  state.lastActionId = '';

  const existing = members[myId] || {};
  await roomRef.child('members/' + myId).set({
    id: myId, name: myName, equipped: getMyOnlineEquipped(), stats: getMyPublicStats(),
    joinedAt: existing.joinedAt || Date.now(), disconnectedAt: null
  });
  await roomRef.child('updatedAt').set(firebase.database.ServerValue.TIMESTAMP);
  setupMemberPresence(roomRef, myId);

  const allMemberIds = Array.from(new Set(Array.of(...Object.keys(members), myId)));
  syncMyActiveRoomRecord(rawCode, roomData.status || 'lobby', allMemberIds);
  try { sessionStorage.setItem('yacht_reconnect', JSON.stringify({ code: rawCode, name: myName })); } catch (e) {}

  document.getElementById('online-choice-step')?.classList.add('hidden');
  document.getElementById('online-join-step')?.classList.add('hidden');
  document.getElementById('online-lobby')?.classList.remove('hidden');
  document.getElementById('lobby-room-code').textContent = rawCode;
  subscribeToRoom(rawCode);
}

function subscribeToRoom(code) {
  if (net.roomRef) net.roomRef.off();
  if (net.graceTimer) clearInterval(net.graceTimer);

  const roomRef = rtdb.ref('rooms/' + code);
  net.roomRef = roomRef;

  net.graceTimer = setInterval(async () => {
    if (!net.roomCode) return;
    try {
      const snap = await roomRef.get();
      if (!snap.exists()) return;
      const roomVal = snap.val() || {};
      const membersMap = roomVal.members || {};
      const now = Date.now();
      const updates = {};

      Object.entries(membersMap).forEach(([k, m]) => {
        if (m && m.disconnectedAt && (now - Number(m.disconnectedAt)) >= DISCONNECT_GRACE_MS) {
          updates['members/' + k] = null;
          delete membersMap[k];
        }
      });

      const hostMember = membersMap[roomVal.hostId];
      if (!hostMember || !isMemberActive(hostMember, now)) {
        const nextHost = pickNextHostId(membersMap, roomVal.hostId);
        if (nextHost && nextHost === net.myId) updates.hostId = nextHost;
      }

      if (Object.keys(updates).length > 0) await roomRef.update(updates);
    } catch (e) {}
  }, 5000);

  roomRef.on('value', (snap) => {
    const data = snap.val();
    if (!data) {
      removeMyActiveRoomRecord(code);
      showToast('Комната закрыта');
      leaveOnlineRoom();
      document.getElementById('modal-mode-setup')?.classList.remove('active');
      document.getElementById('chaos-intro-banner')?.classList.add('hidden');
      document.getElementById('screen-game')?.classList.remove('active');
      document.getElementById('screen-setup')?.classList.add('active');
      document.body.classList.remove('in-game-mode', 'chaos-intro-active');
      return;
    }

    const membersMap = data.members || {};
    const onlineSet = new Set();
    Object.values(membersMap).forEach(m => { if (m && !m.disconnectedAt) onlineSet.add(m.id); });
    state.onlineIds = onlineSet;

    syncMyActiveRoomRecord(code, data.status || 'lobby', Object.keys(membersMap));

    if (!membersMap[data.hostId]) {
      const nextHost = pickNextHostId(membersMap, data.hostId);
      if (nextHost && nextHost === net.myId) roomRef.child('hostId').set(nextHost).catch(() => {});
    }

    const wasHost = net.isHost;
    net.isHost = data.hostId === net.myId;
    if (!wasHost && net.isHost && data.status === 'lobby') showToast('👑 Теперь вы хост комнаты!');

    if (data.reaction && data.reaction.id && data.reaction.id !== net.lastReactionId) {
      net.lastReactionId = data.reaction.id;
      showFloatingReaction(data.reaction.emoji, data.reaction.senderName, data.reaction.colorHex, data.reaction.xPct, data.reaction.yPct);
    }

    if (typeof handleChaosIntroSync === 'function') handleChaosIntroSync(data);

    if (data.status === 'lobby') {
      renderLobbyMembers(membersMap, data.hostId, data);
    } else if (data.status === 'playing' && data.gameState) {
      applyIncomingGameState(data.gameState);
      if (data.rematchVotes) {
        const votes = Object.keys(data.rematchVotes).length;
        const total = state.players.length;
        const btnAgain = document.getElementById('btn-play-again');
        if (btnAgain) btnAgain.textContent = 'ОЖИДАЕМ ИГРОКОВ (' + votes + '/' + total + ')';
        if (votes >= total && net.isHost && !net.restarting) {
          net.restarting = true;
          startOnlineGame().finally(() => { net.restarting = false; });
        }
      }
    }
  });
}

async function sendOnlineReaction(emoji) {
  if (!net.roomCode || !net.myId) return;
  const me = (state.players || Array.of()).find(p => p.peerId === net.myId);
  const senderName = me ? me.name : getMyOnlineName();
  const colorHex = (me && me.color && me.color.hex) ? me.color.hex : '#3B82F6';
  await rtdb.ref('rooms/' + net.roomCode + '/reaction').set({
    id: net.myId + '_' + Date.now(), emoji, senderName, colorHex,
    xPct: Math.floor(20 + Math.random() * 60), yPct: Math.floor(25 + Math.random() * 45)
  }).catch(() => {});
  if (typeof trackDailyQuestEvent === 'function') trackDailyQuestEvent('use_reaction', 1);
}

async function startOnlineGame() {
  if (!net.isHost || !net.roomCode) return;
  const roomRef = rtdb.ref('rooms/' + net.roomCode);
  const data = (await roomRef.get()).val();
  if (!data || !data.members) return;

  const now = Date.now();
  const entries = Object.values(data.members).filter(m => isMemberActive(m, now)).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  if (entries.length < 2) return;

  if ((data.gameVariant || 'classic') === 'chaos') {
    await roomRef.update({
      status: 'chaos_intro',
      rematchVotes: null,
      updatedAt: firebase.database.ServerValue.TIMESTAMP,
      chaosIntro: { endAt: Date.now() + 10000, votes: {} }
    });
    return;
  }

  const jokerEnabled = data.jokerRule !== false;
  const turnLim = typeof data.turnTimeLimit === 'number' ? data.turnTimeLimit : 60;
  const colors = assignRandomColors(entries.length);
  const players = entries.map((m, i) => ({
    peerId: m.id, name: m.name, color: colors.at(i),
    equipped: m.equipped || { diceSkin: 'classic', diceVariant: '', nickEffect: 'default', fxVariant: '', nickEmoji: '', emVariant: '' },
    stats: m.stats || null,
    scores: {}, burnedCats: Array.of(), yahtzeeBonus: 0
  }));

  await roomRef.update({
    status: 'playing', updatedAt: firebase.database.ServerValue.TIMESTAMP, rematchVotes: null, reaction: null,
    gameState: {
      gameId: 'g_' + Date.now(), gameVariant: 'classic', jokerRule: jokerEnabled, turnTimeLimit: turnLim,
      classicTurnDeadline: turnLim > 0 ? (Date.now() + turnLim * 1000) : 0,
      players, currentPlayerIndex: 0, round: 1,
      dice: Array.of(1, 1, 1, 1, 1), held: Array.of(false, false, false, false, false), rollsLeft: 3,
      hasRolledThisTurn: false, lastScoredCell: '', lastMoveCell: '', lastScoredPlayerIdx: -1, animate: false, toastMsg: 'Партия началась! Ходит ' + players.at(0).name
    }
  });
}

function applyIncomingGameState(gs) {
  if (gs.actionId && gs.actionId === state.lastActionId) return;
  const isNewGame = net.lastGameId !== gs.gameId;
  net.lastGameId = gs.gameId;
  if (isNewGame) {
    net.lastAnimKey = '';
    net.lastBurnKey = '';
    net.lastWasMyTurn = false;
  }

  state.mode = 'online';
  state.gameVariant = gs.gameVariant === 'chaos' ? 'chaos' : 'classic';
  state.jokerRule = gs.jokerRule !== false;
  state.turnTimeLimit = typeof gs.turnTimeLimit === 'number' ? gs.turnTimeLimit : 60;
  state.classicTurnDeadline = Number(gs.classicTurnDeadline) || 0;
  state.players = gs.players || Array.of();
  state.players.forEach(p => {
    if (!p.scores) p.scores = {};
    if (!Array.isArray(p.burnedCats)) p.burnedCats = Array.of();
  });
  state.currentPlayerIndex = gs.currentPlayerIndex || 0;
  state.round = gs.round || 1;
  state.dice = gs.dice || Array.of(1, 1, 1, 1, 1);
  state.held = gs.held || Array.of(false, false, false, false, false);
  state.rollsLeft = typeof gs.rollsLeft === 'number' ? gs.rollsLeft : 3;
  state.hasRolledThisTurn = Boolean(gs.hasRolledThisTurn);
  state.chaosEvents = Array.isArray(gs.chaosEvents) ? gs.chaosEvents : Array.of();
  state.chaosRedCell = gs.chaosRedCell || '';
  state.chaosFlipDeg = Number(gs.chaosFlipDeg) || 0;
  state.chaosTurnDeadline = Number(gs.chaosTurnDeadline) || 0;
  state.chaosBurnPauseUntil = Number(gs.chaosBurnPauseUntil) || 0;
  state.lastScoredCell = gs.lastScoredCell || '';
  state.lastMoveCell = gs.lastMoveCell || gs.lastScoredCell || '';
  state.lastScoredPlayerIdx = typeof gs.lastScoredPlayerIdx === 'number' ? gs.lastScoredPlayerIdx : -1;

  if (state.chaosBurnPauseUntil > Date.now()) {
    const burnKey = gs.gameId + '_' + state.chaosBurnPauseUntil;
    if (net.lastBurnKey !== burnKey) {
      net.lastBurnKey = burnKey;
      if (typeof sound !== 'undefined' && sound.burn) sound.burn();
    }
  }

  if (isNewGame) {
    state.prevTotals = {};
    if (typeof setUserPresenceStatus === 'function') setUserPresenceStatus('in_game');
    document.getElementById('modal-mode-setup')?.classList.remove('active');
    document.getElementById('chaos-intro-banner')?.classList.add('hidden');
    document.getElementById('modal-invite-friends')?.classList.remove('active');
    document.getElementById('modal-gameover')?.classList.remove('active');
    document.getElementById('screen-setup')?.classList.remove('active');
    const gameEl = document.getElementById('screen-game');
    gameEl?.classList.remove('is-physical-mode');
    gameEl?.classList.add('active');
    document.getElementById('btn-reactions-toggle')?.classList.remove('hidden');
    document.body.classList.add('in-game-mode');
    document.body.classList.remove('chaos-intro-active');
    if (typeof startMatchTimersLoop === 'function') startMatchTimersLoop();
    window.scrollTo(0, 0);
  }

  const maxRounds = typeof getChaosMaxRounds === 'function' ? getChaosMaxRounds() : 13;
  const nowMyTurn = isMyTurn() && state.round <= maxRounds;
  if (nowMyTurn && !net.lastWasMyTurn && typeof sound !== 'undefined' && sound.myTurn) sound.myTurn();
  net.lastWasMyTurn = nowMyTurn;

  checkSpecialCombos();

  const animKey = gs.gameId + '_' + state.round + '_' + state.currentPlayerIndex + '_' + state.rollsLeft + '_' + state.dice.join('');
  const shouldAnimate = Boolean(gs.animate) && state.hasRolledThisTurn && net.lastAnimKey !== animKey;
  if (shouldAnimate) {
    net.lastAnimKey = animKey;
    if (typeof sound !== 'undefined' && sound.roll) sound.roll();
  }

  renderAll(shouldAnimate);
  if (typeof renderInGameQuestsPC === 'function') renderInGameQuestsPC();

  if (gs.toastMsg && gs.toastMsg !== net.lastToast) { net.lastToast = gs.toastMsg; showToast(gs.toastMsg); }
  if (state.round > maxRounds && !document.getElementById('modal-gameover')?.classList.contains('active')) {
    removeMyActiveRoomRecord(net.roomCode);
    endGame();
  }
}

async function broadcastState(animate = false, toastMsg = '') {
  if (!net.roomCode) return;
  await rtdb.ref('rooms/' + net.roomCode).update({
    updatedAt: firebase.database.ServerValue.TIMESTAMP,
    gameState: {
      gameId: net.lastGameId || ('g_' + Date.now()),
      gameVariant: state.gameVariant || 'classic',
      jokerRule: state.jokerRule !== false,
      turnTimeLimit: typeof state.turnTimeLimit === 'number' ? state.turnTimeLimit : 60,
      classicTurnDeadline: state.classicTurnDeadline || 0,
      actionId: state.lastActionId || '',
      players: state.players,
      currentPlayerIndex: state.currentPlayerIndex,
      round: state.round,
      dice: state.dice,
      held: state.held,
      rollsLeft: state.rollsLeft,
      hasRolledThisTurn: state.hasRolledThisTurn,
      chaosEvents: state.chaosEvents || Array.of(),
      chaosRedCell: state.chaosRedCell || '',
      chaosFlipDeg: state.chaosFlipDeg || 0,
      chaosTurnDeadline: state.chaosTurnDeadline || 0,
      chaosBurnPauseUntil: state.chaosBurnPauseUntil || 0,
      lastScoredCell: state.lastScoredCell,
      lastMoveCell: state.lastMoveCell || '',
      lastScoredPlayerIdx: state.lastScoredPlayerIdx,
      animate: Boolean(animate),
      toastMsg: toastMsg || ''
    }
  }).catch(() => {});
}

async function voteForRematch() {
  if (!net.roomCode || !net.myId) return;
  const btnAgain = document.getElementById('btn-play-again');
  if (btnAgain) btnAgain.disabled = true;
  const roomRef = rtdb.ref('rooms/' + net.roomCode);
  await roomRef.child('rematchVotes/' + net.myId).set(true);
  await roomRef.child('updatedAt').set(firebase.database.ServerValue.TIMESTAMP);
}

function leaveOnlineRoom() {
  if (typeof clearChaosTimers === 'function') clearChaosTimers();
  const closingCode = net.roomCode;
  if (net.roomRef) { net.roomRef.off(); net.roomRef = null; }
  if (net.graceTimer) { clearInterval(net.graceTimer); net.graceTimer = null; }
  if (typeof setUserPresenceStatus === 'function') setUserPresenceStatus('online');
  if (closingCode && net.myId) {
    const roomRef = rtdb.ref('rooms/' + closingCode);
    const leavingId = net.myId;
    roomRef.get().then(snap => {
      if (!snap.exists()) { removeMyActiveRoomRecord(closingCode); return; }
      const val = snap.val() || {};
      const members = val.members || {};
      delete members[leavingId];
      const nextHost = val.hostId === leavingId ? pickNextHostId(members, leavingId) : val.hostId;
      if (Object.keys(members).length === 0) {
        removeMyActiveRoomRecord(closingCode);
        return roomRef.remove();
      }
      if (val.status !== 'playing' && val.status !== 'chaos_intro') removeMyActiveRoomRecord(closingCode);
      const updates = { ['members/' + leavingId]: null };
      if (nextHost && nextHost !== val.hostId) updates.hostId = nextHost;
      return roomRef.update(updates);
    }).catch(() => {});
  }
  net.roomCode = '';
  net.isHost = false;
  try { sessionStorage.removeItem('yacht_reconnect'); } catch (e) {}
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && net.roomCode && net.myId) setupMemberPresence(rtdb.ref('rooms/' + net.roomCode), net.myId);
});

