(function loadPeerLibrary() {
  if (typeof Peer !== 'undefined') return;
  const s = document.createElement('script');
  s.src = 'https://' + 'https://unpkg.com' + 'peerjs@1.5.4/dist/peerjs.min.js';
  s.onerror = () => {
    const fallback = document.createElement('script');
    fallback.src = 'https://' + 'cdn.jsdelivr.net/npm/' + 'peerjs@1.5.4/dist/peerjs.min.js';
    document.head.appendChild(fallback);
  };
  document.head.appendChild(s);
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
  peer: null,
  isHost: false,
  roomCode: '',
  myId: '',
  myName: '',
  conns: new Array(),
  hostConn: null,
  lobbyMembers: new Array()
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

function broadcastState(animate = false, toastMsg = '') {
  if (!net.isHost) return;
  const payload = {
    type: 'SYNC',
    animate,
    toastMsg,
    gameState: {
      players: state.players,
      currentPlayerIndex: state.currentPlayerIndex,
      round: state.round,
      dice: state.dice,
      held: state.held,
      rollsLeft: state.rollsLeft,
      hasRolledThisTurn: state.hasRolledThisTurn
    }
  };
  net.conns.forEach(c => { if (c.open) c.send(payload); });
}

function sendClientAction(action, extra = {}) {
  if (net.hostConn && net.hostConn.open) {
    net.hostConn.send({ type: 'ACTION', action, ...extra });
  }
}

function applySyncedState(data) {
  Object.assign(state, data.gameState);
  state.mode = 'online';
  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  if (data.animate) sound.roll();
  checkSpecialCombos();
  renderAll(data.animate);
  if (data.toastMsg) showToast(data.toastMsg);
  if (state.round > 13) endGame();
}
function renderLobby() {
  document.getElementById('online-entry').classList.add('hidden');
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

function syncLobby() {
  if (!net.isHost) return;
  renderLobby();
  net.conns.forEach(c => {
    if (c.open) c.send({ type: 'LOBBY', members: net.lobbyMembers, code: net.roomCode });
  });
}

function createOnlineRoom() {
  if (typeof Peer === 'undefined') { showToast('Ошибка сети: PeerJS не загружен'); return; }
  const nameInput = document.getElementById('online-my-name').value.trim();
  net.myName = nameInput || 'Игрок 1';
  net.isHost = true;
  net.roomCode = String(Math.floor(1000 + Math.random() * 9000));
  net.conns = new Array();

  const btn = document.getElementById('btn-create-room');
  btn.disabled = true;
  btn.textContent = 'Создаём комнату...';

  net.peer = new Peer(`yacht-room-${net.roomCode}`);
  net.peer.on('open', (id) => {
    net.myId = id;
    net.lobbyMembers = [{ peerId: id, name: net.myName }];
    btn.disabled = false;
    btn.textContent = 'Создать комнату';
    renderLobby();
  });

  net.peer.on('connection', (conn) => {
    conn.on('data', (msg) => {
      if (msg.type === 'JOIN') {
        if (net.lobbyMembers.length >= 8) { conn.send({ type: 'FULL' }); return; }
        net.conns.push(conn);
        net.lobbyMembers.push({ peerId: conn.peer, name: msg.name || `Гость ${net.lobbyMembers.length + 1}` });
        syncLobby();
      } else if (msg.type === 'ACTION') {
        const activePlayer = state.players[state.currentPlayerIndex];
        if (!activePlayer || activePlayer.peerId !== conn.peer) return;
        if (msg.action === 'ROLL') handleRollAction(true);
        if (msg.action === 'HOLD') toggleHold(msg.index);
        if (msg.action === 'SCORE') selectCategory(msg.categoryId);
      }
    });
    conn.on('close', () => {
      net.conns = net.conns.filter(c => c !== conn);
      net.lobbyMembers = net.lobbyMembers.filter(m => m.peerId !== conn.peer);
      syncLobby();
    });
  });

  net.peer.on('error', () => {
    btn.disabled = false;
    btn.textContent = 'Создать комнату';
    showToast('Не удалось создать комнату, попробуйте ещё раз');
  });
}

function joinOnlineRoom() {
  if (typeof Peer === 'undefined') { showToast('Ошибка сети: PeerJS не загружен'); return; }
  const code = document.getElementById('room-code-input').value.trim();
  if (code.length !== 4) { showToast('Введите 4-значный код комнаты'); return; }

  const nameInput = document.getElementById('online-my-name').value.trim();
  net.myName = nameInput || 'Гость';
  net.isHost = false;
  net.roomCode = code;

  const btn = document.getElementById('btn-join-room');
  btn.disabled = true;
  btn.textContent = 'Вход...';

  net.peer = new Peer();
  net.peer.on('open', (id) => {
    net.myId = id;
    const conn = net.peer.connect(`yacht-room-${code}`);
    net.hostConn = conn;
    conn.on('open', () => {
      btn.disabled = false;
      btn.textContent = 'Войти';
      conn.send({ type: 'JOIN', name: net.myName });
    });
    conn.on('data', (msg) => {
      if (msg.type === 'LOBBY') { net.lobbyMembers = msg.members; renderLobby(); }
      if (msg.type === 'SYNC') applySyncedState(msg);
      if (msg.type === 'FULL') showToast('Комната уже заполнена (максимум 8 игроков)');
    });
    conn.on('close', () => {
      showToast('Создатель комнаты отключился');
      setTimeout(() => location.reload(), 1800);
    });
  });
}

function startOnlineGame() {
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

  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  const firstMsg = `Первым ходит ${state.players.at(0).name}!`;
  renderAll();
  showToast(firstMsg);
  broadcastState(false, firstMsg);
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

  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');
  renderAll();
  showToast(`Первым ходит ${state.players.at(0).name}!`);
}

function handleRollAction(animate = true) {
  if (state.mode === 'online' && !net.isHost) { sendClientAction('ROLL'); return; }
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
  if (state.mode === 'online' && !net.isHost) { sendClientAction('HOLD', { index }); return; }
  if (!isMyTurn() || !state.hasRolledThisTurn || state.rollsLeft === 0) return;

  sound.hold();
  state.held[index] = !state.held[index];
  renderDice(false);
  updateRollControls();
  if (state.mode === 'online') broadcastState(false, '');
}

function selectCategory(categoryId) {
  if (state.mode === 'online' && !net.isHost) { sendClientAction('SCORE', { categoryId }); return; }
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

function toggleHold(index) {
  if (state.mode === 'online' && !net.isHost) { sendClientAction('HOLD', { index }); return; }
  if (!isMyTurn() || !state.hasRolledThisTurn || state.rollsLeft === 0) return;

  sound.hold();
  state.held[index] = !state.held[index];
  renderDice(false);
  updateRollControls();
  if (state.mode === 'online') broadcastState(false, '');
}

function selectCategory(categoryId) {
  if (state.mode === 'online' && !net.isHost) { sendClientAction('SCORE', { categoryId }); return; }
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

function buildCategoryRow(cat) {
  const cells = [{ text: cat.name }];
  const canPick = isMyTurn();
  state.players.forEach((p, idx) => {
    const recorded = p.scores[cat.id];
    const isCurrent = idx === state.currentPlayerIndex && state.hasRolledThisTurn && state.round <= 13;
    if (typeof recorded === 'number') {
      cells.push({ text: `${recorded}`, className: 'score-cell' });
    } else if (isCurrent && canPick) {
      const potential = calculateScore(cat.id, state.dice);
      const cls = potential > 0 ? 'score-cell available' : 'score-cell zero-option';
      cells.push({ text: `${potential}`, className: cls, catId: cat.id });
    } else {
      cells.push({ text: '—', className: 'score-cell' });
    }
  });
  return createRow(cells);
}

function renderAll(animate = false) { renderDice(animate); updateRollControls(); renderScoreTable(); }

document.querySelectorAll('.mode-card').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-card').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
    const isOnline = state.mode === 'online';
    document.getElementById('local-setup-box').classList.toggle('hidden', isOnline);
    document.getElementById('online-setup-box').classList.toggle('hidden', !isOnline);
  });
});

document.getElementById('btn-add-player').addEventListener('click', () => {
  if (state.playerNames.length >= 8) return;
  state.playerNames.push(`Игрок ${state.playerNames.length + 1}`);
  renderPlayersSetup();
});
document.getElementById('btn-start-game').addEventListener('click', startGame);
document.getElementById('btn-create-room').addEventListener('click', createOnlineRoom);
document.getElementById('btn-join-room').addEventListener('click', joinOnlineRoom);
document.getElementById('btn-start-online').addEventListener('click', startOnlineGame);

document.getElementById('btn-copy-link').addEventListener('click', () => {
  const url = `${location.origin}${location.pathname}?room=${net.roomCode}`;
  navigator.clipboard.writeText(url).then(() => showToast('Ссылка на комнату скопирована!'));
});

document.getElementById('btn-roll').addEventListener('click', () => handleRollAction(true));

document.getElementById('btn-theme').addEventListener('click', (e) => {
  state.themeIndex = (state.themeIndex + 1) % THEMES.length;
  const theme = THEMES[state.themeIndex];
  document.documentElement.setAttribute('data-theme', theme);
  e.target.textContent = theme === 'dark' ? '☀️' : '🌙';
});

document.getElementById('btn-sound').addEventListener('click', (e) => {
  sound.enabled = !sound.enabled;
  e.target.textContent = sound.enabled ? '🔊' : '🔇';
});

document.getElementById('btn-home').addEventListener('click', () => {
  if (document.getElementById('screen-game').classList.contains('active') && !confirm('Вернуться в меню?')) return;
  location.href = location.pathname;
});

const modalRules = document.getElementById('modal-rules');
document.getElementById('btn-rules').addEventListener('click', () => modalRules.classList.add('active'));
document.getElementById('btn-close-rules').addEventListener('click', () => modalRules.classList.remove('active'));
modalRules.addEventListener('click', (e) => { if (e.target === modalRules) modalRules.classList.remove('active'); });

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

const modalGameOver = document.getElementById('modal-gameover');
document.getElementById('btn-play-again').addEventListener('click', () => {
  modalGameOver.classList.remove('active');
  if (state.mode === 'online') {
    if (net.isHost) startOnlineGame();
    else showToast('Ожидаем рестарт от создателя комнаты');
  } else {
    startGame();
  }
});
document.getElementById('btn-to-menu').addEventListener('click', () => { location.href = location.pathname; });

const urlParams = new URLSearchParams(location.search);
const roomFromUrl = urlParams.get('room');
if (roomFromUrl) {
  document.querySelectorAll('.mode-card').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-mode="online"]').classList.add('active');
  state.mode = 'online';
  document.getElementById('local-setup-box').classList.add('hidden');
  document.getElementById('online-setup-box').classList.remove('hidden');
  document.getElementById('room-code-input').value = roomFromUrl;
}

renderPlayersSetup();
renderVisualRules();
