const THEMES = ['dark', 'light'];

const CATEGORIES = [
  { id: 'ones', name: 'Единицы (1)', section: 'upper' },
  { id: 'twos', name: 'Двойки (2)', section: 'upper' },
  { id: 'threes', name: 'Тройки (3)', section: 'upper' },
  { id: 'fours', name: 'Четвёрки (4)', section: 'upper' },
  { id: 'fives', name: 'Пятёрки (5)', section: 'upper' },
  { id: 'sixes', name: 'Шестёрки (6)', section: 'upper' },
  { id: 'threeKind', name: 'Тройка', section: 'lower' },
  { id: 'fourKind', name: 'Каре', section: 'lower' },
  { id: 'fullHouse', name: 'Фулл-хаус', section: 'lower' },
  { id: 'smallStraight', name: 'Малый стрит', section: 'lower' },
  { id: 'largeStraight', name: 'Большой стрит', section: 'lower' },
  { id: 'yahtzee', name: 'ЯХТА (5 одинаковых)', section: 'lower' },
  { id: 'chance', name: 'Шанс', section: 'lower' }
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
  roll() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => this.playTone(180 + Math.random() * 140, 'triangle', 0.06, 0.1), i * 55);
    }
  }
  hold() { this.playTone(520, 'sine', 0.08, 0.08); }
  score() {
    this.playTone(440, 'sine', 0.1, 0.1);
    setTimeout(() => this.playTone(660, 'sine', 0.16, 0.1), 80);
  }
  win() {
    '523,659,784,1046'.split(',').map(Number).forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.25, 0.12), idx * 120);
    });
  }
}

const sound = new SoundEngine();

const state = {
  themeIndex: 0,
  playerNames: ['Игрок 1', 'Игрок 2'],
  players: new Array(),
  currentPlayerIndex: 0,
  round: 1,
  dice: '1,2,3,4,5'.split(',').map(Number),
  held: [false, false, false, false, false],
  rollsLeft: 3,
  hasRolledThisTurn: false
};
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
    case 'fullHouse': {
      const hasThree = counts.includes(3);
      const hasTwo = counts.includes(2);
      return (hasThree && hasTwo) || maxCount === 5 ? 25 : 0;
    }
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
  for (const id of upperIds) {
    if (typeof player.scores[id] === 'number') upperSum += player.scores[id];
  }
  const bonus = upperSum >= 63 ? 35 : 0;

  let lowerSum = 0;
  for (const id of lowerIds) {
    if (typeof player.scores[id] === 'number') lowerSum += player.scores[id];
  }
  const grandTotal = upperSum + bonus + lowerSum + player.yahtzeeBonus;
  return { upperSum, bonus, lowerSum, yahtzeeBonus: player.yahtzeeBonus, grandTotal };
}

const elSetupScreen = document.getElementById('screen-setup');
const elGameScreen = document.getElementById('screen-game');
const elPlayersList = document.getElementById('players-list');
const elPlayerCount = document.getElementById('player-count');

function renderPlayersSetup() {
  elPlayerCount.textContent = state.playerNames.length;
  elPlayersList.innerHTML = '';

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
      const delBtn = document.createElement('button');
      delBtn.className = 'icon-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'Удалить игрока';
      delBtn.addEventListener('click', () => {
        state.playerNames.splice(idx, 1);
        renderPlayersSetup();
      });
      row.appendChild(delBtn);
    }
    elPlayersList.appendChild(row);
  });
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

  elSetupScreen.classList.remove('active');
  elGameScreen.classList.add('active');
  renderAll();
}

function resetTurn() {
  state.held = [false, false, false, false, false];
  state.rollsLeft = 3;
  state.hasRolledThisTurn = false;
}
function rollDice(animate = true) {
  if (state.rollsLeft <= 0) return;
  sound.roll();
  state.rollsLeft--;
  state.hasRolledThisTurn = true;

  for (let i = 0; i < 5; i++) {
    if (!state.held[i]) state.dice[i] = Math.floor(Math.random() * 6) + 1;
  }
  renderDice(animate);
  renderScoreTable();
  updateRollControls();
}

function toggleHold(index) {
  if (!state.hasRolledThisTurn || state.rollsLeft === 0) return;
  sound.hold();
  state.held[index] = !state.held[index];
  renderDice(false);
}

function selectCategory(categoryId) {
  if (!state.hasRolledThisTurn) return;
  const player = state.players[state.currentPlayerIndex];
  if (typeof player.scores[categoryId] === 'number') return;

  const isYahtzeeRoll = calculateScore('yahtzee', state.dice) === 50;
  if (isYahtzeeRoll && player.scores.yahtzee === 50) player.yahtzeeBonus += 100;

  player.scores[categoryId] = calculateScore(categoryId, state.dice);
  sound.score();

  if (state.currentPlayerIndex < state.players.length - 1) {
    state.currentPlayerIndex++;
  } else {
    state.currentPlayerIndex = 0;
    state.round++;
  }

  if (state.round > 13) { endGame(); return; }
  resetTurn();
  renderAll();
}

function endGame() {
  sound.win();
  renderScoreTable();
  const sorted = [...state.players]
    .map(p => ({ name: p.name, total: getPlayerTotals(p).grandTotal }))
    .sort((a, b) => b.total - a.total);

  const elLeaderboard = document.getElementById('leaderboard');
  elLeaderboard.innerHTML = '';
  sorted.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = idx === 0 ? 'leader-row winner' : 'leader-row';
    const left = document.createElement('span');
    left.textContent = `${idx === 0 ? '👑 ' : `${idx + 1}. `}${p.name}`;
    const right = document.createElement('strong');
    right.textContent = `${p.total} очк.`;
    row.append(left, right);
    elLeaderboard.appendChild(row);
  });
  document.getElementById('modal-gameover').classList.add('active');
}

function renderDice(animate = false) {
  const container = document.getElementById('dice-container');
  container.innerHTML = '';
  state.dice.forEach((value, idx) => {
    const dieEl = document.createElement('div');
    dieEl.className = 'die';
    if (!state.hasRolledThisTurn) dieEl.classList.add('unrolled');
    if (state.held[idx]) dieEl.classList.add('held');
    if (animate && !state.held[idx]) dieEl.classList.add('rolling');

    const pips = PIP_MAP[value];
    for (let cell = 0; cell < 9; cell++) {
      const span = document.createElement('span');
      if (pips.includes(cell)) span.className = 'pip';
      dieEl.appendChild(span);
    }
    dieEl.addEventListener('click', () => toggleHold(idx));
    container.appendChild(dieEl);
  });
}

function updateRollControls() {
  const currentPlayer = state.players[state.currentPlayerIndex];
  document.getElementById('current-player-name').textContent = currentPlayer.name;
  document.getElementById('current-round').textContent = Math.min(state.round, 13);
  document.getElementById('rolls-left').textContent = state.rollsLeft;
  document.getElementById('btn-roll').disabled = state.rollsLeft === 0;

  const hint = document.getElementById('dice-hint');
  if (!state.hasRolledThisTurn) hint.textContent = 'Нажмите «Бросить кости», чтобы сделать первый бросок';
  else if (state.rollsLeft > 0) hint.textContent = 'Нажмите на кубики, чтобы заморозить их, или запишите очки';
  else hint.textContent = 'Броски закончились — выберите строчку в таблице';
}

function createRow(cellsData, rowClass = '') {
  const tr = document.createElement('tr');
  if (rowClass) tr.className = rowClass;
  cellsData.forEach(cell => {
    const el = document.createElement(cell.tag || 'td');
    el.textContent = cell.text;
    if (cell.className) el.className = cell.className;
    if (cell.colSpan) el.colSpan = cell.colSpan;
    if (cell.catId) el.addEventListener('click', () => selectCategory(cell.catId));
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
    const totals = getPlayerTotals(p);
    upperCells.push({ text: `${totals.upperSum} / 63` });
    bonusCells.push({ text: totals.bonus > 0 ? '+35' : '0' });
  });
  tbody.appendChild(createRow(upperCells, 'row-summary'));
  tbody.appendChild(createRow(bonusCells, 'row-summary'));

  tbody.appendChild(createRow([{ text: 'Нижняя секция', colSpan: spanAll }], 'row-section-header'));
  CATEGORIES.filter(c => c.section === 'lower').forEach(cat => tbody.appendChild(buildCategoryRow(cat)));

  const yBonusCells = [{ text: 'Бонус Яхта (+100)' }];
  const grandCells = [{ text: 'ИТОГО' }];
  state.players.forEach(p => {
    const totals = getPlayerTotals(p);
    yBonusCells.push({ text: p.yahtzeeBonus > 0 ? `+${p.yahtzeeBonus}` : '0' });
    grandCells.push({ text: `${totals.grandTotal}` });
  });
  tbody.appendChild(createRow(yBonusCells, 'row-summary'));
  tbody.appendChild(createRow(grandCells, 'row-grand-total'));
  table.appendChild(tbody);
}

function buildCategoryRow(cat) {
  const cells = [{ text: cat.name }];
  state.players.forEach((p, idx) => {
    const recorded = p.scores[cat.id];
    const isCurrent = idx === state.currentPlayerIndex && state.hasRolledThisTurn && state.round <= 13;
    if (typeof recorded === 'number') {
      cells.push({ text: `${recorded}`, className: 'score-cell' });
    } else if (isCurrent) {
      const potential = calculateScore(cat.id, state.dice);
      const cls = potential > 0 ? 'score-cell available' : 'score-cell zero-option';
      cells.push({ text: `${potential}`, className: cls, catId: cat.id });
    } else {
      cells.push({ text: '—', className: 'score-cell' });
    }
  });
  return createRow(cells);
}

function renderAll() { renderDice(false); updateRollControls(); renderScoreTable(); }

document.getElementById('btn-add-player').addEventListener('click', () => {
  if (state.playerNames.length >= 8) return;
  state.playerNames.push(`Игрок ${state.playerNames.length + 1}`);
  renderPlayersSetup();
});
document.getElementById('btn-start-game').addEventListener('click', startGame);
document.getElementById('btn-roll').addEventListener('click', () => rollDice(true));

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
  if (elGameScreen.classList.contains('active') && !confirm('Вернуться в меню? Текущая партия будет сброшена.')) return;
  elGameScreen.classList.remove('active');
  elSetupScreen.classList.add('active');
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
document.getElementById('btn-play-again').addEventListener('click', () => { modalGameOver.classList.remove('active'); startGame(); });
document.getElementById('btn-to-menu').addEventListener('click', () => {
  modalGameOver.classList.remove('active');
  elGameScreen.classList.remove('active');
  elSetupScreen.classList.add('active');
});

renderPlayersSetup();
