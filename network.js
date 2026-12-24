const net = {
  isHost: false,
  roomCode: '',
  myId: '',
  myName: '',
  lobbyMembers: new Array(),
  lastToastId: '',
  lastReactionId: '',
  lastGameId: '',
  seq: 0,
  lastSeq: 0,
  lastWasMyTurn: false,
  hasVotedRematch: false,
  restarting: false
};

const DB_URL = 'https://' + ['yacht-3187e-default-rtdb', 'europe-west1', 'firebasedatabase', 'app'].join('.');
let roomStream = null;
let lastSyncHash = '';
let broadcastTimer = null;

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

async function dbRequest(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body !== null) opts.body = JSON.stringify(body);
  const res = await fetch(DB_URL + '/rooms/' + path + '.json', opts);
  if (!res.ok) throw new Error('DB error');
  return res.json();
}

function stopSyncLoop() {
  if (roomStream) {
    roomStream.close();
    roomStream = null;
  }
}

function leaveOnlineRoom() {
  if (net.roomCode && net.myId) {
    dbRequest(net.roomCode + '/members/' + net.myId, 'DELETE').catch(() => {});
    dbRequest(net.roomCode + '/rematchVotes/' + net.myId, 'DELETE').catch(() => {});
  }
  stopSyncLoop();
  net.roomCode = '';
  net.lastWasMyTurn = false;
  net.hasVotedRematch = false;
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

  const hostMember = members[0];
  if (hostMember && hostMember.peerId === net.myId) net.isHost = true;

  if (net.isHost && total >= 2 && readyCount >= total && !net.restarting) {
    net.restarting = true;
    net.lobbyMembers = members;
    startOnlineGame().finally(() => { net.restarting = false; });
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

  if (room.lastReaction && room.lastReaction.id && room.lastReaction.id !== net.lastReactionId) {
    net.lastReactionId = room.lastReaction.id;
    spawnReactionBubble(room.lastReaction.reactionId, room.lastReaction.authorName, room.lastReaction.color);
  }

  const members = room.members ? Object.values(room.members) : new Array();
  members.sort((a, b) => a.joinedAt - b.joinedAt);

  if (members.length === 0) {
    dbRequest(net.roomCode, 'DELETE').catch(() => {});
    return;
  }

  if (room.status === 'lobby') {
    const lobbyHash = JSON.stringify(members);
    if (lobbyHash !== lastSyncHash) {
      lastSyncHash = lobbyHash;
      net.lobbyMembers = members;
      renderLobby();
    }
  } else if (room.status === 'playing' && room.gameState) {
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
      net.lastSeq = 0;
      net.seq = 0;
      net.lastWasMyTurn = false;
      state.round = 1;
      state.currentPlayerIndex = 0;
      state.lastScoredCell = '';
      resetTurn();
      document.getElementById('modal-gameover').classList.remove('active');
    } else if (isGameOverOpen || (gs.round || 1) > 13) {
      updateRematchUI(members, room.rematchVotes);
    }

    const isFirstOpen = !isGameActive;
    if (!isFirstOpen && !isNewGameStart && gs.senderId === net.myId) return;
    if (!isFirstOpen && !isNewGameStart && typeof gs.seq === 'number' && gs.seq <= (net.lastSeq || 0)) return;
    if (typeof gs.seq === 'number') net.lastSeq = gs.seq;

    const safePlayers = (gs.players || []).map((p, i) => ({
      ...p,
      color: p.color || PLAYER_COLORS[i % PLAYER_COLORS.length],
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

  let currentRoom = null;
  roomStream = new EventSource(DB_URL + '/rooms/' + net.roomCode + '.json');

  const applyPatch = (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (!msg) return;
      if (msg.path === '/') {
        currentRoom = msg.data;
      } else if (currentRoom && typeof msg.path === 'string') {
        const parts = msg.path.split('/').filter(Boolean);
        let target = currentRoom;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!target[parts[i]]) target[parts[i]] = {};
          target = target[parts[i]];
        }
        const lastKey = parts[parts.length - 1];
        if (msg.data === null) delete target[lastKey];
        else target[lastKey] = msg.data;
      }
      handleRoomSnapshot(currentRoom);
    } catch (e) {}
  };

  roomStream.addEventListener('put', (e) => applyPatch(e.data));
  roomStream.addEventListener('patch', (e) => applyPatch(e.data));
}

function broadcastState(animate = false, toastMsg = '') {
  if (state.mode !== 'online' || !net.roomCode) return;
  const toastId = toastMsg ? (Date.now() + '-' + Math.random()) : (net.lastToastId || '');
  if (toastMsg) net.lastToastId = toastId;

  net.seq = (net.seq || 0) + 1;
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
    seq: net.seq,
    updatedAt: Date.now()
  };

  clearTimeout(broadcastTimer);
  const sendNow = () => dbRequest(net.roomCode + '/gameState', 'PUT', gameState).catch(() => {});
  if (animate || toastMsg) sendNow();
  else broadcastTimer = setTimeout(sendNow, 120);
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
    nameSpan.textContent = m.name + (m.peerId === net.myId ? ' (Вы)' : '');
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
  const nameInput = document.getElementById('online-my-name').value.trim();
  net.myName = nameInput || 'Игрок 1';
  net.isHost = true;
  net.myId = 'u_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  net.roomCode = String(Math.floor(1000 + Math.random() * 9000));
  lastSyncHash = '';
  net.seq = 0;
  net.lastSeq = 0;
  net.lastGameId = '';

  const btn = document.getElementById('btn-choose-create');
  btn.disabled = true;
  btn.textContent = 'СОЗДАЁМ КОМНАТУ...';

  try {
    const hostMember = { peerId: net.myId, name: net.myName, joinedAt: Date.now() };
    await dbRequest(net.roomCode, 'PUT', {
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

  const nameInput = (forcedName || document.getElementById('online-my-name').value).trim();
  const cleanName = nameInput || 'Гость';
  net.myName = cleanName;
  net.roomCode = code;
  lastSyncHash = '';
  net.seq = 0;
  net.lastSeq = 0;
  net.lastGameId = '';

  const btn = document.getElementById('btn-join-room');
  if (btn) { btn.disabled = true; btn.textContent = 'ПОДКЛЮЧЕНИЕ...'; }

  try {
    const room = await dbRequest(code);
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
      if (room.status === 'playing' && room.gameState) {
        net.lastSeq = (room.gameState.seq || 1) - 1;
        handleRoomSnapshot(room);
      } else {
        renderLobby();
      }
      startSyncLoop();
      return;
    }

    if (existing.length >= 8) { showToast('Комната уже заполнена (максимум 8 игроков)'); return; }

    net.isHost = false;
    net.myId = 'u_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const me = { peerId: net.myId, name: cleanName, joinedAt: Date.now() };
    await dbRequest(code + '/members/' + net.myId, 'PUT', me);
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
  if (!net.isHost || net.lobbyMembers.length < 2) return;
  state.mode = 'online';
  const colors = assignRandomColors(net.lobbyMembers.length);
  state.players = net.lobbyMembers.map((m, i) => ({
    name: m.name,
    peerId: m.peerId,
    color: colors[i],
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  state.lastScoredCell = '';
  net.seq = 0;
  net.lastSeq = 0;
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
  await dbRequest(net.roomCode + '/rematchVotes', 'DELETE').catch(() => {});
  await dbRequest(net.roomCode + '/status', 'PUT', 'playing');
  await broadcastState(false, firstMsg);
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
    await dbRequest(net.roomCode + '/rematchVotes/' + net.myId, 'PUT', true);
    const room = await dbRequest(net.roomCode);
    if (!room || !room.members) return;

    const members = Object.values(room.members).sort((a, b) => a.joinedAt - b.joinedAt);
    const activeIds = members.map(m => m.peerId).filter(Boolean);
    const votesObj = room.rematchVotes || {};
    const readyCount = Object.keys(votesObj).filter(id => activeIds.includes(id)).length;

    updateRematchUI(members, votesObj);

    if (activeIds.length >= 2 && readyCount >= activeIds.length && !net.restarting) {
      net.restarting = true;
      net.isHost = true;
      net.lobbyMembers = members;
      await startOnlineGame();
      net.restarting = false;
    } else {
      setTimeout(async () => {
        if (document.getElementById('modal-gameover').classList.contains('active') && net.roomCode) {
          const freshRoom = await dbRequest(net.roomCode).catch(() => null);
          if (freshRoom) handleRoomSnapshot(freshRoom);
        }
      }, 1200);
    }
  } catch (e) {
    net.hasVotedRematch = false;
  }
}

document.addEventListener('visibilitychange', () => {
  const isGameActive = document.getElementById('screen-game').classList.contains('active');
  const isLobbyActive = document.getElementById('modal-mode-setup').classList.contains('active');
  if (document.visibilityState === 'visible' && state.mode === 'online' && net.roomCode && (isGameActive || isLobbyActive)) {
    startSyncLoop();
  }
});
