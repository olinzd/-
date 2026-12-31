const state = {
  themeIndex: 0,
  showHints: true,
  mode: 'virtual',
  gameVariant: 'classic',
  playerNames: Array.of('Игрок 1', 'Игрок 2'),
  players: Array.of(),
  onlineIds: new Set(),
  currentPlayerIndex: 0,
  round: 1,
  dice: Array.of(1, 2, 3, 4, 5),
  held: Array.of(false, false, false, false, false),
  rollsLeft: 3,
  hasRolledThisTurn: false,
  highlightedIndices: Array.of(),
  previewIndices: Array.of(),
  lastAnnouncedKey: '',
  reactionCooldown: false,
  lastScoredCell: '',
  prevTotals: {},
  chaosEvents: Array.of(),
  chaosRedCell: '',
  chaosFlipDeg: 0,
  chaosTurnDeadline: 0,
  chaosBurnPauseUntil: 0
};

function assignRandomColors(count) {
  const pool = Array.of(...PLAYER_COLORS);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool.at(i);
    pool[i] = pool.at(j);
    pool[j] = tmp;
  }
  return Array.from({ length: count }, (_, idx) => pool[idx % pool.length]);
}

function isMyTurn() {
  if (state.mode !== 'online') return true;
  const active = state.players[state.currentPlayerIndex];
  return Boolean(active && active.peerId === net.myId);
}


function getComboIndices(categoryId, dice) {
  const counts = new Array(7).fill(0);
  dice.forEach(d => counts[d]++);
  const res = Array.of();
  const allIndices = Array.from({ length: dice.length }, (_, idx) => idx);

  const upperMap = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 };
  if (upperMap[categoryId]) {
    const target = upperMap[categoryId];
    dice.forEach((d, i) => { if (d === target) res.push(i); });
    return res;
  }

  if (categoryId === 'threeKind' || categoryId === 'fourKind') {
    const need = categoryId === 'threeKind' ? 3 : 4;
    let targetVal = 0;
    for (let v = 1; v <= 6; v++) {
      if (counts[v] >= need) targetVal = v;
    }
    if (!targetVal) return res;
    dice.forEach((d, i) => { if (d === targetVal) res.push(i); });
    return res;
  }

  if (categoryId === 'fullHouse') {
    const has3 = counts.some(c => c >= 3);
    const pairVals = counts.filter(c => c >= 2).length;
    if ((has3 && pairVals >= 2) || Math.max(...counts) >= 5) return allIndices;
    return res;
  }

  if (categoryId === 'smallStraight') {
    const seqs = Array.of(Array.of(1, 2, 3, 4), Array.of(2, 3, 4, 5), Array.of(3, 4, 5, 6));
    for (const nums of seqs) {
      if (nums.every(n => dice.includes(n))) {
        nums.forEach(n => res.push(dice.indexOf(n)));
        return res;
      }
    }
    return res;
  }

  if (categoryId === 'largeStraight') {
    const seqs = Array.of(Array.of(1, 2, 3, 4, 5), Array.of(2, 3, 4, 5, 6));
    for (const nums of seqs) {
      if (nums.every(n => dice.includes(n))) {
        nums.forEach(n => res.push(dice.indexOf(n)));
        return res;
      }
    }
    return res;
  }

  if (categoryId === 'yahtzee') {
    if (Math.max(...counts) >= 5) {
      let targetVal = 0;
      for (let v = 1; v <= 6; v++) if (counts[v] >= 5) targetVal = v;
      dice.forEach((d, i) => { if (d === targetVal && res.length < 5) res.push(i); });
    }
    return res;
  }

  if (categoryId === 'chance') return allIndices;
  return res;
}


function calculateScore(categoryId, dice, forceZero = false) {
  if (forceZero) return 0;
  const counts = new Array(7).fill(0);
  let sum = 0;
  for (const d of dice) { counts[d]++; sum += d; }
  const maxCount = Math.max(...counts);
  const uniqueSorted = [...new Set(dice)].sort((a, b) => a - b);
  const str = uniqueSorted.join('');

  let raw = 0;
  switch (categoryId) {
    case 'ones': raw = counts[1] * 1; break;
    case 'twos': raw = counts[2] * 2; break;
    case 'threes': raw = counts[3] * 3; break;
    case 'fours': raw = counts[4] * 4; break;
    case 'fives': raw = counts[5] * 5; break;
    case 'sixes': raw = counts[6] * 6; break;
    case 'threeKind': raw = maxCount >= 3 ? sum : 0; break;
    case 'fourKind': raw = maxCount >= 4 ? sum : 0; break;
    case 'fullHouse': {
      const has3 = counts.some(c => c >= 3);
      const pairVals = counts.filter(c => c >= 2).length;
      raw = (has3 && pairVals >= 2) || maxCount >= 5 ? 25 : 0;
      break;
    }
    case 'smallStraight':
      raw = str.includes('1234') || str.includes('2345') || str.includes('3456') ? 30 : 0;
      break;
    case 'largeStraight':
      raw = str.includes('12345') || str.includes('23456') ? 40 : 0;
      break;
    case 'yahtzee':
      raw = maxCount >= 5 ? 50 : 0;
      break;
    case 'chance':
      raw = sum;
      break;
    default:
      raw = 0;
  }

  if (raw > 0 && typeof isChaosGame === 'function' && isChaosGame() && state.chaosRedCell === categoryId) {
    return Math.round(raw * 1.5);
  }
  return raw;
}

function getPlayerTotals(player) {
  const upperIds = Array.of('ones', 'twos', 'threes', 'fours', 'fives', 'sixes');
  const lowerIds = Array.of('threeKind', 'fourKind', 'fullHouse', 'smallStraight', 'largeStraight', 'yahtzee', 'chance');
  let upperSum = 0;
  for (const id of upperIds) if (typeof player.scores[id] === 'number') upperSum += player.scores[id];
  const bonus = upperSum >= 63 ? 35 : 0;
  let lowerSum = 0;
  for (const id of lowerIds) if (typeof player.scores[id] === 'number') lowerSum += player.scores[id];
  const yBonus = player.yahtzeeBonus || 0;
  return { upperSum, bonus, lowerSum, yahtzeeBonus: yBonus, grandTotal: upperSum + bonus + lowerSum + yBonus };
}


