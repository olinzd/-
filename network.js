const net = {
  isHost: false,
  roomCode: '',
  myId: '',
  myName: '',
  lobbyMembers: new Array(),
  lastToastId: '',
  lastReactionId: '',
  lastGameId: '',
  lastUpdateTs: 0,
  lastWasMyTurn: false,
  hasVotedRematch: false,
  restarting: false,
  roomRef: null
};

let presenceRef = null;
let broadcastTimer = null;

function getMyResolvedName(fallbackInputId = 'online-my-name', defaultName = 'Игрок') {
  if (typeof authState !== 'undefined' && authState.user && authState.profile && authState.profile.nickname) {
    return authState.profile.nickname.trim().slice(0, 16);
  }
  const el = document.getElementById(fallbackInputId);
  const val = el ? el.value.trim() : '';
  return val || defaultName;
}

function getMyOnlineEquipped() {
  if (typeof authState !== 'undefined' && authState.profile && authState.profile.equipped) {
    const p = authState.profile;
    const eq = p.equipped;
    const vars = p.specialVariants || {};
    const getVar = (key) => {
      if (!key || !key.endsWith('__special')) return '';
      const base = key.split('__')[0];
      return vars[base] || '';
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


function saveSessionReconnect() {
  try {
    if (net.roomCode && net.myName) {
      sessionStorage.setItem('yacht_reconnect', JSON.stringify({
        code: net.roomCode,
        name: net.myName,
        myId: net.myId,
        isHost: net.isHost
      }));
    } else {
      sessionStorage.removeItem('yacht_reconnect');
    }
  } catch (e) {}
}

function stopSyncLoop() {
  if (net.roomRef) {
    net.roomRef.off();
    net.roomRef = null;
  }
  if (presenceRef) {
    presenceRef.off();
    presenceRef = null;
  }
}

function bindPresence() {
  if (presenceRef) presenceRef.off();
  if (!net.roomCode || !net.myId) return;

  const myStatusRef = rtdb.ref('rooms/' + net.roomCode + '/online/' + net.myId);
  presenceRef = rtdb.ref('.info/connected');
  presenceRef.on('value', (snap) => {
    if (snap.val() === true && net.roomCode) {
      myStatusRef.onDisconnect().remove();
      myStatusRef.set(true);
    }
  });
}

function leaveOnlineRoom() {
  if (net.roomCode && net.myId) {
    rtdb.ref('rooms/' + net.roomCode + '/online/' + net.myId).remove().catch(() => {});
    rtdb.ref('rooms/' + net.roomCode + '/members/' + net.myId).remove().catch(() => {});
    rtdb.ref('rooms/' + net.roomCode + '/rematchVotes/' + net.myId).remove().catch(() => {});
  }
  stopSyncLoop();
  net.roomCode = '';
  net.lastWasMyTurn = false;
  net.hasVotedRematch = false;
  state.onlineIds = new Set();
  saveSessionReconnect();
}

function updateRematchUI(members, votesObj) {
  const btn = document.getElementById('btn-play-again');
  if (!btn || state.mode !== 'online') return;

  const activeIds = (members || []).map(m => m.peerId).filter(Boolean);
  const total = activeIds.length;

  if (total < 2) {
    btn.disabled = true;
    btn.textContent = 'СОПЕРНИК ВЫШЕЛ ИЗ КОМНАТЫ';
    return;
  }

  const votedIds = votesObj ? Object.keys(votesObj).filter(id => activeIds.includes(id)) : new Array();
  const readyCount = votedIds.length;
  const iVoted = votedIds.includes(net.myId);

  if (iVoted) {
    btn.disabled = true;
    btn.textContent = 'ОЖИДАЕМ ИГРОКОВ (' + readyCount + '/' + total + ')...';
  } else {
    btn.disabled = false;
    btn.textContent = 'СЫГРАТЬ ЕЩЁ РАЗ (' + readyCount + '/' + total + ')';
  }
}
function handleRoomSnapshot(room) {
  if (!room) {
    stopSyncLoop();
    net.roomCode = '';
    saveSessionReconnect();
    showToast('Комната была закрыта');
    setTimeout(() => location.reload(), 1600);
    return;
  }

  const prevOnline = new Set(state.onlineIds);
  const nextOnline = new Set(room.online ? Object.keys(room.online) : new Array());
  state.onlineIds = nextOnline;

  if (prevOnline.size > 0 && state.players.length > 0) {
    state.players.forEach(p => {
      if (p.peerId && p.peerId !== net.myId && prevOnline.has(p.peerId) && !nextOnline.has(p.peerId)) {
        showToast(p.name + ' отключился от игры');
      }
    });
  }

  if (room.lastReaction && room.lastReaction.id && room.lastReaction.id !== net.lastReactionId) {
    net.lastReactionId = room.lastReaction.id;
    spawnReactionBubble(room.lastReaction.reactionId, room.lastReaction.authorName, room.lastReaction.color);
  }

  const members = room.members ? Object.values(room.members) : new Array();
  members.sort((a, b) => a.joinedAt - b.joinedAt);

  if (members.length === 0) {
    rtdb.ref('rooms/' + net.roomCode).remove().catch(() => {});
    return;
  }

  if (members[0] && members[0].peerId === net.myId) {
    net.isHost = true;
  }

  if (room.status === 'lobby') {
    net.lobbyMembers = members;
    renderLobby();
    return;
  }

  if (room.status === 'playing' && room.gameState) {
    const isGameActive = document.getElementById('screen-game').classList.contains('active');
    const isModalSetupOpen = document.getElementById('modal-mode-setup').classList.contains('active');
    const isGameOverOpen = document.getElementById('modal-gameover').classList.contains('active');

    if (!isGameActive && !isModalSetupOpen) {
      stopSyncLoop();
      net.roomCode = '';
      return;
    }

    const gs = room.gameState;
    const currentGid = gs.gameId || 'default';
    const isNewGameStart = currentGid !== net.lastGameId;

    if (isNewGameStart) {
      net.lastGameId = currentGid;
      net.hasVotedRematch = false;
      net.lastUpdateTs = 0;
      net.lastWasMyTurn = false;
      state.lastScoredCell = '';
      state.prevTotals = {};
      document.getElementById('modal-gameover').classList.remove('active');
    } else if (isGameOverOpen || (gs.round || 1) > 13) {
      updateRematchUI(members, room.rematchVotes);
    }

    const isFirstOpen = !isGameActive;
    const msgTs = gs.updatedAt || 0;

    if (!isFirstOpen && !isNewGameStart && gs.senderId === net.myId) {
      renderScoreTable();
      updateRollControls();
      return;
    }
    if (!isFirstOpen && !isNewGameStart && msgTs <= net.lastUpdateTs) {
      renderScoreTable();
      updateRollControls();
      return;
    }
    net.lastUpdateTs = msgTs;

    const safePlayers = (gs.players || []).map((p, i) => ({
      ...p,
      color: p.color || PLAYER_COLORS[i % PLAYER_COLORS.length],
      equipped: p.equipped || { diceSkin: 'classic', nickBg: 'default', nickEmoji: '' },
      scores: isNewGameStart ? {} : (p.scores || {}),
      yahtzeeBonus: isNewGameStart ? 0 : (p.yahtzeeBonus || 0)
    }));

    Object.assign(state, {
      players: safePlayers,
      currentPlayerIndex: isNewGameStart ? 0 : (gs.currentPlayerIndex || 0),
      round: isNewGameStart ? 1 : (gs.round || 1),
      dice: gs.dice || '1,2,3,4,5'.split(',').map(Number),
      held: isNewGameStart ? [false, false, false, false, false] : (gs.held || [false, false, false, false, false]),
      rollsLeft: isNewGameStart ? 3 : (typeof gs.rollsLeft === 'number' ? gs.rollsLeft : 3),
      hasRolledThisTurn: isNewGameStart ? false : Boolean(gs.hasRolledThisTurn),
      mode: 'online'
    });

    if (isFirstOpen) {
      document.getElementById('modal-mode-setup').classList.remove('active');
      document.getElementById('screen-setup').classList.remove('active');
      document.getElementById('screen-game').classList.add('active');
    }

    if (gs.animate && !isMyTurn()) sound.roll();
    checkSpecialCombos();
    renderAll(Boolean(gs.animate && !isMyTurn()));

    if (gs.toastMsg && gs.toastId !== net.lastToastId) {
      net.lastToastId = gs.toastId;
      showToast(gs.toastMsg);
    }

    if (state.round > 13 && !isNewGameStart && !document.getElementById('modal-gameover').classList.contains('active')) {
      endGame();
      updateRematchUI(members, room.rematchVotes);
    }
  }
}

function startSyncLoop() {
  stopSyncLoop();
  if (!net.roomCode) return;
  net.roomRef = rtdb.ref('rooms/' + net.roomCode);
  bindPresence();
  net.roomRef.on('value', (snapshot) => {
    handleRoomSnapshot(snapshot.val());
  });
}
function broadcastState(animate = false, toastMsg = '') {
  if (state.mode !== 'online' || !net.roomCode) return;
  const toastId = toastMsg ? (Date.now() + '-' + Math.random()) : (net.lastToastId || '');
  if (toastMsg) net.lastToastId = toastId;

  const gameState = {
    gameId: net.lastGameId || '',
    players: state.players,
    currentPlayerIndex: state.currentPlayerIndex,
    round: state.round,
    dice: state.dice,
    held: state.held,
    rollsLeft: state.rollsLeft,
    hasRolledThisTurn: state.hasRolledThisTurn,
    animate,
    toastMsg,
    toastId,
    senderId: net.myId,
    updatedAt: Date.now()
  };

  clearTimeout(broadcastTimer);
  const sendNow = () => rtdb.ref('rooms/' + net.roomCode + '/gameState').set(gameState).catch(() => {});
  if (animate || toastMsg) sendNow();
  else broadcastTimer = setTimeout(sendNow, 100);
}

function renderLobby() {
  document.getElementById('online-choice-step').classList.add('hidden');
  document.getElementById('online-join-step').classList.add('hidden');
  document.getElementById('online-lobby').classList.remove('hidden');
  document.getElementById('lobby-room-code').textContent = net.roomCode;
  document.getElementById('lobby-count').textContent = net.lobbyMembers.length;

  const list = document.getElementById('lobby-players-list');
  list.innerHTML = '';
  net.lobbyMembers.forEach((m, i) => {
    const row = document.createElement('div');
    row.className = 'lobby-member';
    const nameSpan = document.createElement('span');
    const emojiPrefix = m.equipped && m.equipped.nickEmoji ? (m.equipped.nickEmoji + ' ') : '';
    nameSpan.textContent = emojiPrefix + m.name + (m.peerId === net.myId ? ' (Вы)' : '');
    const roleSpan = document.createElement('span');
    roleSpan.className = 'badge';
    roleSpan.textContent = i === 0 ? 'Хост' : 'Гость';
    row.append(nameSpan, roleSpan);
    list.appendChild(row);
  });

  const startBtn = document.getElementById('btn-start-online');
  const waitText = document.getElementById('lobby-wait-text');
  if (net.isHost) {
    startBtn.classList.remove('hidden');
    startBtn.disabled = net.lobbyMembers.length < 2;
    waitText.classList.add('hidden');
  } else {
    startBtn.classList.add('hidden');
    waitText.classList.remove('hidden');
  }
}

async function createOnlineRoom() {
  net.myName = getMyResolvedName('online-my-name', 'Игрок 1');
  net.isHost = true;
  net.myId = 'u_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  net.roomCode = String(Math.floor(1000 + Math.random() * 9000));
  net.lastUpdateTs = 0;
  net.lastGameId = '';

  const btn = document.getElementById('btn-choose-create');
  btn.disabled = true;
  btn.textContent = 'СОЗДАЁМ КОМНАТУ...';

  try {
    const hostMember = {
      peerId: net.myId,
      uid: (authState && authState.user) ? authState.user.uid : '',
      name: net.myName,
      equipped: getMyEquippedCosmetics(),
      joinedAt: Date.now()
    };
    await rtdb.ref('rooms/' + net.roomCode).set({
      status: 'lobby',
      createdAt: Date.now(),
      members: { [net.myId]: hostMember }
    });
    net.lobbyMembers = [hostMember];
    saveSessionReconnect();
    renderLobby();
    startSyncLoop();
  } catch (e) {
    showToast('Не удалось подключиться к серверу, проверьте интернет');
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ СОЗДАТЬ КОМНАТУ';
  }
}
async function joinOnlineRoom(forcedCode = null, forcedName = null) {
  const code = (forcedCode || document.getElementById('room-code-input').value).trim();
  if (code.length !== 4) { showToast('Введите 4-значный код комнаты'); return; }

  const cleanName = (forcedName || getMyResolvedName('online-my-name', 'Гость')).trim();
  net.myName = cleanName;
  net.roomCode = code;
  net.lastUpdateTs = 0;
  net.lastGameId = '';

  const btn = document.getElementById('btn-join-room');
  if (btn) { btn.disabled = true; btn.textContent = 'ПОДКЛЮЧЕНИЕ...'; }

  try {
    const snap = await rtdb.ref('rooms/' + code).get();
    const room = snap.val();
    if (!room) { showToast('Комната с таким кодом не найдена'); return; }

    const existing = room.members ? Object.values(room.members) : new Array();
    const sameMember = existing.find(m => m.name.trim().toLowerCase() === cleanName.toLowerCase());

    if (room.status === 'playing' && !sameMember) {
      showToast('Игра уже идёт — введите то же имя, чтобы вернуться в неё');
      return;
    }

    if (sameMember) {
      net.myId = sameMember.peerId;
      net.isHost = existing[0] && existing[0].peerId === sameMember.peerId;
      net.lobbyMembers = existing.sort((a, b) => a.joinedAt - b.joinedAt);
      saveSessionReconnect();
      showToast('С возвращением, ' + cleanName + '!');
      startSyncLoop();
      return;
    }

    if (existing.length >= 8) { showToast('Комната уже заполнена (максимум 8 игроков)'); return; }

    net.isHost = false;
    net.myId = 'u_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const me = {
      peerId: net.myId,
      uid: (authState && authState.user) ? authState.user.uid : '',
      name: cleanName,
      equipped: getMyEquippedCosmetics(),
      joinedAt: Date.now()
    };
    await rtdb.ref('rooms/' + code + '/members/' + net.myId).set(me);
    net.lobbyMembers = [...existing, me].sort((a, b) => a.joinedAt - b.joinedAt);
    saveSessionReconnect();
    renderLobby();
    startSyncLoop();
  } catch (e) {
    showToast('Ошибка подключения к комнате');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'ПОДКЛЮЧИТЬСЯ'; }
  }
}

async function startOnlineGame() {
  if (net.lobbyMembers.length < 2) return;
  state.mode = 'online';
  const colors = assignRandomColors(net.lobbyMembers.length);
  state.players = net.lobbyMembers.map((m, i) => ({
    name: m.name,
    peerId: m.peerId,
    uid: m.uid || '',
    equipped: m.equipped || { diceSkin: 'classic', nickBg: 'default', nickEmoji: '' },
    color: colors[i],
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.lastScoredCell = '';
  state.prevTotals = {};
  net.lastUpdateTs = 0;
  net.hasVotedRematch = false;
  net.lastWasMyTurn = false;
  net.lastGameId = 'g_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  resetTurn();

  document.getElementById('modal-gameover').classList.remove('active');
  document.getElementById('modal-mode-setup').classList.remove('active');
  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  const firstMsg = 'Первым ходит ' + state.players.at(0).name + '!';
  renderAll();
  showToast(firstMsg);

  await rtdb.ref('rooms/' + net.roomCode).update({
    status: 'playing',
    rematchVotes: null,
    gameState: {
      gameId: net.lastGameId,
      players: state.players,
      currentPlayerIndex: 0,
      round: 1,
      dice: state.dice,
      held: state.held,
      rollsLeft: 3,
      hasRolledThisTurn: false,
      animate: false,
      toastMsg: firstMsg,
      toastId: Date.now() + '-start',
      senderId: net.myId,
      updatedAt: Date.now()
    }
  });
}

async function voteForRematch() {
  if (state.mode !== 'online' || !net.roomCode || net.hasVotedRematch) return;
  net.hasVotedRematch = true;

  const btn = document.getElementById('btn-play-again');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'ОЖИДАЕМ ИГРОКОВ...';
  }

  try {
    await rtdb.ref('rooms/' + net.roomCode + '/rematchVotes/' + net.myId).set(true);
    const snap = await rtdb.ref('rooms/' + net.roomCode).get();
    const room = snap.val();
    if (!room || !room.members) return;

    const members = Object.values(room.members).sort((a, b) => a.joinedAt - b.joinedAt);
    const activeIds = members.map(m => m.peerId).filter(Boolean);
    const votesObj = room.rematchVotes || {};
    const readyCount = Object.keys(votesObj).filter(id => activeIds.includes(id)).length;

    updateRematchUI(members, votesObj);

    if (activeIds.length >= 2 && readyCount >= activeIds.length && !net.restarting) {
      net.restarting = true;
      net.lobbyMembers = members;
      await startOnlineGame();
      net.restarting = false;
    }
  } catch (e) {
    net.hasVotedRematch = false;
  }
}
