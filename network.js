const net = {
  isHost: false,
  roomCode: '',
  myId: '',
  myName: '',
  lobbyMembers: new Array(),
  lastToastId: '',
  lastReactionId: '',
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

async function dbRequest(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body !== null) opts.body = JSON.stringify(body);
  const res = await fetch(`${DB_URL}/rooms/${path}.json`, opts);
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
    dbRequest(`${net.roomCode}/members/${net.myId}`, 'DELETE').catch(() => {});
    dbRequest(`${net.roomCode}/rematchVotes/${net.myId}`, 'DELETE').catch(() => {});
  }
  stopSyncLoop();
  net.roomCode = '';
  net.lastWasMyTurn = false;
  net.hasVotedRematch = false;
}

function updateRematchUI(members, votesObj) {
  const btn = document.getElementById('btn-play-again');
  if (!btn || state.mode !== 'online') return;

  const activeIds = members.map(m => m.peerId);
  const total = activeIds.length;
  const votedIds = votesObj ? Object.keys(votesObj).filter(id => activeIds.includes(id)) : new Array();
  const readyCount = votedIds.length;
  const iVoted = votedIds.includes(net.myId);

  if (total < 2) {
    btn.disabled = true;
    btn.textContent = 'СОПЕРНИК ВЫШЕЛ ИЗ КОМНАТЫ';
    return;
  }

  if (iVoted) {
    btn.disabled = true;
    btn.textContent = `ОЖИДАЕМ ИГРОКОВ (${readyCount}/${total})...`;
  } else {
    btn.disabled = false;
    btn.textContent = `СЫГРАТЬ ЕЩЁ РАЗ (${readyCount}/${total})`;
  }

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

    if (isGameOverOpen && gs.round === 1 && !gs.hasRolledThisTurn) {
      document.getElementById('modal-gameover').classList.remove('active');
      net.hasVotedRematch = false;
      net.lastSeq = 0;
    }

    if (isGameActive && !isGameOverOpen && members.length < 2 && (gs.round || 1) <= 13) {
      leaveOnlineRoom();
      showToast('Соперник покинул игру');
      document.getElementById('modal-gameover').classList.remove('active');
      document.getElementById('screen-game').classList.remove('active');
      document.getElementById('screen-setup').classList.add('active');
      return;
    }

    if (isGameOverOpen || (gs.round || 1) > 13) {
      updateRematchUI(members, room.rematchVotes);
    }

    const isFirstOpen = !isGameActive;
    if (!isFirstOpen && !isGameOverOpen && gs.senderId === net.myId) return;
    if (!isFirstOpen && !isGameOverOpen && typeof gs.seq === 'number' && gs.seq <= (net.lastSeq || 0)) return;
    if (typeof gs.seq === 'number') net.lastSeq = gs.seq;

    const safePlayers = (gs.players || []).map((p, i) => ({
      ...p,
      color: p.color || PLAYER_COLORS[i % PLAYER_COLORS.length],
      scores: p.scores || {},
      yahtzeeBonus: p.yahtzeeBonus || 0
    }));

    Object.assign(state, {
      players: safePlayers,
      currentPlayerIndex: gs.currentPlayerIndex || 0,
      round: gs.round || 1,
      dice: gs.dice || '1,2,3,4,5'.split(',').map(Number),
      held: gs.held || [false, false, false, false, false],
      rollsLeft: typeof gs.rollsLeft === 'number' ? gs.rollsLeft : 3,
      hasRolledThisTurn: Boolean(gs.hasRolledThisTurn),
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
    if (state.round > 13 && !isGameOverOpen) {
      endGame();
      updateRematchUI(members, room.rematchVotes);
    }
  }
}
