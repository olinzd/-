(function loadExternalAssets() {
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  const gHost = ['fonts', 'googleapis', 'com'].join('.');
  fontLink.href = 'https://' + gHost + '/css2?family=Days+One&family=Fira+Sans+Condensed:wght@400;700;800&display=swap';
  document.head.appendChild(fontLink);
})();

const THEMES = ['dark', 'light'];

const CATEGORIES = [
  { id: 'ones', name: 'Единицы (1)', section: 'upper', desc: 'Сумма всех единиц', sample: '1,1,1,4,5', active: '0,1,2' },
  { id: 'twos', name: 'Двойки (2)', section: 'upper', desc: 'Сумма всех двоек', sample: '2,2,2,3,6', active: '0,1,2' },
  { id: 'threes', name: 'Тройки (3)', section: 'upper', desc: 'Сумма всех троек', sample: '3,3,3,3,1', active: '0,1,2,3' },
  { id: 'fours', name: 'Четвёрки (4)', section: 'upper', desc: 'Сумма всех четвёрок', sample: '4,4,4,2,5', active: '0,1,2' },
  { id: 'fives', name: 'Пятёрки (5)', section: 'upper', desc: 'Сумма всех пятёрок', sample: '5,5,5,1,6', active: '0,1,2' },
  { id: 'sixes', name: 'Шестёрки (6)', section: 'upper', desc: 'Сумма всех шестёрок', sample: '6,6,6,6,2', active: '0,1,2,3' },
  { id: 'threeKind', name: 'Тройка', section: 'lower', desc: 'От 3 одинаковых (сумма всех 5 костей)', sample: '4,4,4,2,5', active: '0,1,2' },
  { id: 'fourKind', name: 'Каре', section: 'lower', desc: 'От 4 одинаковых (сумма всех 5 костей)', sample: '3,3,3,3,6', active: '0,1,2,3' },
  { id: 'fullHouse', name: 'Фулл-хаус', section: 'lower', desc: '3 одинаковых + 2 одинаковых (25 очк.)', sample: '5,5,5,2,2', active: '0,1,2,3,4' },
  { id: 'smallStraight', name: 'Малый стрит', section: 'lower', desc: '4 числа подряд (30 очк.)', sample: '1,2,3,4,6', active: '0,1,2,3' },
  { id: 'largeStraight', name: 'Большой стрит', section: 'lower', desc: '5 чисел подряд (40 очк.)', sample: '2,3,4,5,6', active: '0,1,2,3,4' },
  { id: 'yahtzee', name: 'ЯХТА (5 одинаковых)', section: 'lower', desc: 'Все 5 кубиков одинаковые (50 очк.)', sample: '6,6,6,6,6', active: '0,1,2,3,4' },
  { id: 'chance', name: 'Шанс', section: 'lower', desc: 'Любые кости (сумма всех 5 костей)', sample: '6,5,4,4,2', active: '0,1,2,3,4' }
];

const PIP_MAP = {
  1: '4'.split(',').map(Number),
  2: '2,6'.split(',').map(Number),
  3: '2,4,6'.split(',').map(Number),
  4: '0,2,6,8'.split(',').map(Number),
  5: '0,2,4,6,8'.split(',').map(Number),
  6: '0,2,3,5,6,8'.split(',').map(Number)
};

class SoundEngine {
  constructor() { this.enabled = true; this.ctx = null; }
  init() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
  playTone(freq, type, duration, vol = 0.12) {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }
  roll() { for (let i = 0; i < 4; i++) setTimeout(() => this.playTone(180 + Math.random() * 140, 'triangle', 0.06, 0.1), i * 55); }
  tick() { this.playTone(360, 'sine', 0.04, 0.06); }
  hold() { this.playTone(520, 'sine', 0.08, 0.08); }
  score() { this.playTone(440, 'sine', 0.1, 0.1); setTimeout(() => this.playTone(660, 'sine', 0.16, 0.1), 80); }
  combo() { '523,659,784'.split(',').map(Number).forEach((f, idx) => setTimeout(() => this.playTone(f, 'sine', 0.18, 0.11), idx * 70)); }
  yahtzee() { '523,659,784,1046,1318'.split(',').map(Number).forEach((f, idx) => setTimeout(() => this.playTone(f, 'triangle', 0.3, 0.15), idx * 95)); }
  win() { '523,659,784,1046'.split(',').map(Number).forEach((f, idx) => setTimeout(() => this.playTone(f, 'triangle', 0.25, 0.12), idx * 120)); }
}

const sound = new SoundEngine();

const state = {
  themeIndex: 0,
  mode: 'virtual',
  playerNames: ['Игрок 1', 'Игрок 2'],
  players: new Array(),
  currentPlayerIndex: 0,
  round: 1,
  dice: '1,2,3,4,5'.split(',').map(Number),
  held: [false, false, false, false, false],
  rollsLeft: 3,
  hasRolledThisTurn: false,
  highlightedIndices: new Array(),
  lastAnnouncedKey: ''
};

const net = {
  isHost: false,
  roomCode: '',
  myId: '',
  myName: '',
  lobbyMembers: new Array(),
  lastToastId: ''
};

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
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    p.style.animationDelay = `${Math.random() * 0.35}s`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 3800);
  }
}

function checkSpecialCombos() {
  if (!state.hasRolledThisTurn) return;
  const priority = [
    { id: 'yahtzee', label: '🎉 ЯХТА! Пять одинаковых!', type: 'yahtzee' },
    { id: 'largeStraight', label: '🔥 Большой стрит!', type: 'combo' },
    { id: 'smallStraight', label: '✨ Малый стрит!', type: 'combo' },
    { id: 'fullHouse', label: '🏠 Фулл-хаус!', type: 'combo' },
    { id: 'fourKind', label: '💥 Каре!', type: 'combo' },
    { id: 'threeKind', label: '🎲 Тройка!', type: 'combo' }
  ];

  for (const item of priority) {
    if (calculateScore(item.id, state.dice) > 0) {
      const key = `${state.round}-${state.currentPlayerIndex}-${item.id}-${state.dice.join('')}`;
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

const DB_URL = 'https://' + ['yacht-3187e-default-rtdb', 'europe-west1', 'firebasedatabase', 'app'].join('.');
let roomStream = null;
let lastSyncHash = '';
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

function handleRoomSnapshot(room) {
  if (!room) {
    stopSyncLoop();
    showToast('Комната была закрыта');
    setTimeout(() => location.reload(), 1600);
    return;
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
    const gs = room.gameState;
    const isFirstOpen = !document.getElementById('screen-game').classList.contains('active');

    // Не перезаписываем свой экран собственным эхом от сервера
    if (!isFirstOpen && gs.senderId === net.myId) return;
    // Отбрасываем устаревшие пакеты, если они пришли не по порядку
    if (!isFirstOpen && typeof gs.seq === 'number' && gs.seq <= (net.lastSeq || 0)) return;
    if (typeof gs.seq === 'number') net.lastSeq = gs.seq;

    const safePlayers = (gs.players || []).map(p => ({
      ...p,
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
    if (state.round > 13) endGame();
  }
}

function startSyncLoop() {
  stopSyncLoop();
  if (!net.roomCode) return;

  let currentRoom = null;
  roomStream = new EventSource(`${DB_URL}/rooms/${net.roomCode}.json`);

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

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.mode === 'online' && net.roomCode) {
    startSyncLoop();
  }
});

let broadcastTimer = null;
function broadcastState(animate = false, toastMsg = '') {
  if (state.mode !== 'online' || !net.roomCode) return;
  const toastId = toastMsg ? `${Date.now()}-${Math.random()}` : (net.lastToastId || '');
  if (toastMsg) net.lastToastId = toastId;

  net.seq = (net.seq || 0) + 1;
  const gameState = {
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
  const sendNow = () => dbRequest(`${net.roomCode}/gameState`, 'PUT', gameState).catch(() => {});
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
    nameSpan.textContent = `${m.name}${m.peerId === net.myId ? ' (Вы)' : ''}`;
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
  net.myId = `u_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  net.roomCode = String(Math.floor(1000 + Math.random() * 9000));
  lastSyncHash = '';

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
    renderLobby();
    startSyncLoop();
  } catch (e) {
    showToast('Не удалось подключиться к серверу, проверьте интернет');
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ СОЗДАТЬ КОМНАТУ';
  }
}

async function joinOnlineRoom() {
  const code = document.getElementById('room-code-input').value.trim();
  if (code.length !== 4) { showToast('Введите 4-значный код комнаты'); return; }

  const nameInput = document.getElementById('online-my-name').value.trim();
  net.myName = nameInput || 'Гость';
  net.isHost = false;
  net.myId = `u_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  net.roomCode = code;
  lastSyncHash = '';

  const btn = document.getElementById('btn-join-room');
  btn.disabled = true;
  btn.textContent = 'ПОДКЛЮЧЕНИЕ...';

  try {
    const room = await dbRequest(code);
    if (!room) {
      showToast('Комната с таким кодом не найдена');
      return;
    }
    const existing = room.members ? Object.values(room.members) : new Array();
    if (existing.length >= 8) {
      showToast('Комната уже заполнена (максимум 8 игроков)');
      return;
    }
    const me = { peerId: net.myId, name: net.myName, joinedAt: Date.now() };
    await dbRequest(`${code}/members/${net.myId}`, 'PUT', me);
    net.lobbyMembers = [...existing, me].sort((a, b) => a.joinedAt - b.joinedAt);
    renderLobby();
    startSyncLoop();
  } catch (e) {
    showToast('Ошибка подключения к комнате');
  } finally {
    btn.disabled = false;
    btn.textContent = 'ПОДКЛЮЧИТЬСЯ';
  }
}

async function startOnlineGame() {
  if (!net.isHost || net.lobbyMembers.length < 2) return;
  state.mode = 'online';
  state.players = net.lobbyMembers.map(m => ({
    name: m.name,
    peerId: m.peerId,
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  resetTurn();

  document.getElementById('modal-mode-setup').classList.remove('active');
  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  const firstMsg = `Первым ходит ${state.players.at(0).name}!`;
  renderAll();
  showToast(firstMsg);
  await dbRequest(`${net.roomCode}/status`, 'PUT', 'playing');
  await broadcastState(false, firstMsg);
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
    input.placeholder = `Игрок ${idx + 1}`;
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
  state.players = state.playerNames.map((name, i) => ({
    name: name.trim() || `Игрок ${i + 1}`,
    scores: {},
    yahtzeeBonus: 0
  }));
  state.currentPlayerIndex = 0;
  state.round = 1;
  resetTurn();

  document.getElementById('modal-mode-setup').classList.remove('active');
  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  renderAll();
  showToast(`Первым ходит ${state.players.at(0).name}!`);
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
  const nextMsg = `Ход переходит к ${state.players[state.currentPlayerIndex].name}`;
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
    left.textContent = `${idx === 0 ? '👑 ' : `${idx + 1}. `}${p.name}`;
    const right = document.createElement('strong');
    right.textContent = `${p.total} очк.`;
    row.append(left, right);
    box.appendChild(row);
  });
  document.getElementById('modal-gameover').classList.add('active');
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
  const isPhys = state.mode === 'physical';
  const isOnline = state.mode === 'online';
  const myTurn = isMyTurn();
  const unheldCount = state.held.filter(h => !h).length;
  const rollNum = 3 - state.rollsLeft;

  document.getElementById('current-player-name').textContent = p.name;
  document.getElementById('current-round').textContent = Math.min(state.round, 13);

  const btnRoll = document.getElementById('btn-roll');
  const badge = document.getElementById('roll-status-badge');
  const canRoll = myTurn && state.rollsLeft > 0 && !(isPhys && unheldCount === 0);

  btnRoll.disabled = !canRoll;
  btnRoll.classList.toggle('can-roll', canRoll);

  const hint = document.getElementById('dice-hint');
  if (isOnline && !myTurn) {
    badge.textContent = `ХОДИТ ${p.name.toUpperCase()}...`;
    hint.textContent = 'Наблюдайте за бросками соперника';
  } else if (!isPhys) {
    badge.textContent = canRoll ? `БРОСОК ${rollNum} ИЗ 3 • НАЖМИ` : `БРОСОК 3 ИЗ 3 • ВЫБЕРИ ОЧКИ`;
    if (!state.hasRolledThisTurn) hint.textContent = `${p.name}, нажмите на плашку броска выше`;
    else if (state.rollsLeft > 0) hint.textContent = 'Кликните по костям для холда или выберите строчку';
    else hint.textContent = 'Броски закончились — запишите результат в таблицу';
  } else {
    if (!state.hasRolledThisTurn) {
      badge.textContent = 'БРОСОК 0 ИЗ 3 • Я БРОСИЛ';
      hint.textContent = `${p.name}, бросьте 5 костей на столе и нажмите плашку`;
    } else if (state.rollsLeft > 0) {
      badge.textContent = canRoll ? `БРОСОК ${rollNum} ИЗ 3 • ПЕРЕБРОСИЛ (${unheldCount})` : 'ВСЕ КОСТИ В ХОЛДЕ';
      hint.textContent = unheldCount > 0 ? `Стрелками выставьте значения. Холдите нужные и бросьте ${unheldCount} кост.` : 'Все 5 костей в холде — выберите строчку в таблице';
    } else {
      badge.textContent = 'БРОСОК 3 ИЗ 3 • ЗАПИШИ ОЧКИ';
      hint.textContent = 'Выставьте финальные значения стрелками и запишите очки';
    }
  }
}

function createRow(cellsData, rowClass = '') {
  const tr = document.createElement('tr');
  if (rowClass) tr.className = rowClass;
  cellsData.forEach(cell => {
    const el = document.createElement(cell.tag || 'td');
    el.textContent = cell.text;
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
    headCells.push({ tag: 'th', text: p.name, className: isActive ? 'active-col' : '' });
  });
  thead.appendChild(createRow(headCells));
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  const spanAll = state.players.length + 1;

  tbody.appendChild(createRow([{ text: 'Верхняя секция (Бонус +35 от 63 очк.)', colSpan: spanAll }], 'row-section-header'));
  CATEGORIES.filter(c => c.section === 'upper').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const upperCells = [{ text: 'Сумма верха' }];
  const bonusCells = [{ text: 'Бонус (+35)' }];
  state.players.forEach(p => {
    const t = getPlayerTotals(p);
    upperCells.push({ text: `${t.upperSum} / 63` });
    bonusCells.push({ text: t.bonus > 0 ? '+35' : '0' });
  });
  tbody.appendChild(createRow(upperCells, 'row-summary'));
  tbody.appendChild(createRow(bonusCells, 'row-summary'));

  tbody.appendChild(createRow([{ text: 'Нижняя секция', colSpan: spanAll }], 'row-section-header'));
  CATEGORIES.filter(c => c.section === 'lower').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const yBonusCells = [{ text: 'Бонус Яхта (+100)' }];
  const grandCells = [{ text: 'ИТОГО' }];
  state.players.forEach(p => {
    const t = getPlayerTotals(p);
    yBonusCells.push({ text: p.yahtzeeBonus > 0 ? `+${p.yahtzeeBonus}` : '0' });
    grandCells.push({ text: `${t.grandTotal}` });
  });
  tbody.appendChild(createRow(yBonusCells, 'row-summary'));
  tbody.appendChild(createRow(grandCells, 'row-grand-total'));
  table.appendChild(tbody);
}

function buildCategoryRow(cat) {
  const cells = [{ text: cat.name }];
  state.players.forEach((p, idx) => {
    const val = p.scores[cat.id];
    const isActivePlayer = idx === state.currentPlayerIndex && state.round <= 13 && isMyTurn();
    if (typeof val === 'number') {
      cells.push({ text: String(val), className: 'score-cell' });
    } else if (isActivePlayer && state.hasRolledThisTurn) {
      const pot = calculateScore(cat.id, state.dice);
      cells.push({ text: pot > 0 ? `+${pot}` : '0', className: pot > 0 ? 'score-cell available' : 'score-cell zero-option', catId: cat.id });
    } else {
      cells.push({ text: '—', className: 'score-cell' });
    }
  });
  return createRow(cells);
}

function renderAll(animate = false) {
  renderDice(animate);
  updateRollControls();
  renderScoreTable();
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
  if (thumb) thumb.style.transform = `translateX(${idx * 100}%)`;
}

function applyTheme(idx) {
  state.themeIndex = (idx + THEMES.length) % THEMES.length;
  const theme = THEMES[state.themeIndex];
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('btn-theme').textContent = theme === 'dark' ? '☀️' : '🌙';
}

function bindEvents() {
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setMobileModeIndex(Number(btn.dataset.index)));
  });
  document.querySelectorAll('.mode-tile').forEach(tile => {
    tile.addEventListener('click', () => openModeSetup(tile.dataset.mode));
  });
  document.getElementById('btn-close-setup').addEventListener('click', () => {
    stopSyncLoop();
    document.getElementById('modal-mode-setup').classList.remove('active');
  });
  document.getElementById('btn-add-player').addEventListener('click', () => {
    if (state.playerNames.length >= 8) { showToast('Максимум 8 игроков'); return; }
    state.playerNames.push(`Игрок ${state.playerNames.length + 1}`);
    renderPlayersSetup();
  });
  document.getElementById('btn-start-game').addEventListener('click', startGame);
  document.getElementById('btn-roll').addEventListener('click', () => handleRollAction(true));

  document.getElementById('btn-choose-create').addEventListener('click', createOnlineRoom);
  document.getElementById('btn-choose-join').addEventListener('click', () => {
    document.getElementById('online-choice-step').classList.add('hidden');
    document.getElementById('online-join-step').classList.remove('hidden');
  });
  document.getElementById('btn-back-online-choice').addEventListener('click', () => {
    document.getElementById('online-join-step').classList.add('hidden');
    document.getElementById('online-choice-step').classList.remove('hidden');
  });
  document.getElementById('btn-join-room').addEventListener('click', joinOnlineRoom);
  document.getElementById('btn-start-online').addEventListener('click', startOnlineGame);
  document.getElementById('btn-copy-link').addEventListener('click', () => {
    const shareUrl = `${location.origin}${location.pathname}?room=${net.roomCode}`;
    navigator.clipboard?.writeText(shareUrl);
    showToast(`Ссылка на комнату ${net.roomCode} скопирована!`);
  });

  document.getElementById('btn-theme').addEventListener('click', () => applyTheme(state.themeIndex + 1));
  document.getElementById('btn-sound').addEventListener('click', () => {
    sound.enabled = !sound.enabled;
    document.getElementById('btn-sound').textContent = sound.enabled ? '🔊' : '🔇';
    showToast(sound.enabled ? 'Звук включён' : 'Звук выключен');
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
    stopSyncLoop();
    document.getElementById('screen-game').classList.remove('active');
    document.getElementById('screen-setup').classList.add('active');
  });
  document.getElementById('btn-play-again').addEventListener('click', () => {
    document.getElementById('modal-gameover').classList.remove('active');
    if (state.mode === 'online') {
      if (net.isHost) startOnlineGame();
      else showToast('Ждём перезапуска от хоста');
    } else {
      startGame();
    }
  });
  document.getElementById('btn-to-menu').addEventListener('click', () => {
    stopSyncLoop();
    document.getElementById('modal-gameover').classList.remove('active');
    document.getElementById('screen-game').classList.remove('active');
    document.getElementById('screen-setup').classList.add('active');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(0);
  renderVisualRules();
  bindEvents();
  setMobileModeIndex(0);

  const params = new URLSearchParams(location.search);
  const autoRoom = params.get('room');
  if (autoRoom && /^\d{4}$/.test(autoRoom)) {
    openModeSetup('online');
    document.getElementById('online-choice-step').classList.add('hidden');
    document.getElementById('online-join-step').classList.remove('hidden');
    document.getElementById('room-code-input').value = autoRoom;
  }
});
