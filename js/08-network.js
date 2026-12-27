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
  graceTimer: null
};

const ROOM_TTL_MS = 30 * 60 * 1000;
const DISCONNECT_GRACE_MS = 45 * 1000;

function getMyOnlineEquipped() {
  if (isUserLoggedIn()) {
    const p = authState.profile;
    const eq = p.equipped || {};
    const vars = p.specialVariants || {};
    const getVar = (key) => {
      if (!key || !key.endsWith('__special')) return '';
      return vars[key.split('__')[0]] || '';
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

function setupMemberPresence(roomRef, myId) {
  const discRef = roomRef.child('members/' + myId + '/disconnectedAt');
  discRef.set(null).catch(() => {});
  discRef.onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
}

function renderLobbyMembers(membersMap, hostId) {
  const list = document.getElementById('lobby-players-list');
  const countEl = document.getElementById('lobby-count');
  const btnStart = document.getElementById('btn-start-online');
  const waitText = document.getElementById('lobby-wait-text');
  if (!list) return;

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
  const code = generateRoomCode();
  const myId = isUserLoggedIn() ? authState.user.uid : ('guest_' + Math.random().toString(36).slice(2, 9));

  net.roomCode = code;
  net.myId = myId;
  net.isHost = true;
  net.lastGameId = '';
  net.lastWasMyTurn = false;
  net.lastReactionId = '';
  net.lastAnimKey = '';

  const roomRef = rtdb.ref('rooms/' + code);
  await roomRef.set({
    code, hostId: myId, status: 'lobby',
    createdAt: firebase.database.ServerValue.TIMESTAMP,
    updatedAt: firebase.database.ServerValue.TIMESTAMP,
    members: { [myId]: { id: myId, name: myName, equipped: getMyOnlineEquipped(), stats: getMyPublicStats(), joinedAt: Date.now(), disconnectedAt: null } }
  });

  setupMemberPresence(roomRef, myId);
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
  if (!snap.exists()) { showToast('Комната ' + rawCode + ' не найдена'); return; }

  const roomData = snap.val();
  const members = roomData.members || {};
  const myName = forcedName || getMyOnlineName();
  const myId = isUserLoggedIn() ? authState.user.uid : ('guest_' + Math.random().toString(36).slice(2, 9));

  if (!members[myId] && Object.keys(members).length >= 8) { showToast('В комнате уже максимум 8 игроков'); return; }

  net.roomCode = rawCode;
  net.myId = myId;
  net.isHost = roomData.hostId === myId;
  net.lastGameId = '';
  net.lastWasMyTurn = false;
  net.lastReactionId = '';
  net.lastAnimKey = '';

  const existing = members[myId] || {};
  await roomRef.child('members/' + myId).set({
    id: myId, name: myName, equipped: getMyOnlineEquipped(), stats: getMyPublicStats(),
    joinedAt: existing.joinedAt || Date.now(), disconnectedAt: null
  });
  await roomRef.child('updatedAt').set(firebase.database.ServerValue.TIMESTAMP);
  setupMemberPresence(roomRef, myId);

  try { sessionStorage.setItem('yacht_reconnect', JSON.stringify({ code: rawCode, name: myName })); } catch (e) {}

  document.getElementById('online-choice-step')?.classList.add('hidden');
  document.getElementById('online-join-step')?.classList.add('hidden');
  document.getElementById('online-lobby')?.classList.remove('hidden');
  document.getElementById('lobby-room-code').textContent = rawCode;
  subscribeToRoom(rawCode);
}

