const state = {
  themeIndex: 0,
  showHints: true,
  mode: 'virtual',
  playerNames: ['Игрок 1', 'Игрок 2'],
  players: [],
  onlineIds: new Set(),
  currentPlayerIndex: 0,
  round: 1,
  dice: Array.of(1, 2, 3, 4, 5),
  held: [false, false, false, false, false],
  rollsLeft: 3,
  hasRolledThisTurn: false,
  highlightedIndices: [],
  previewIndices: [],
  lastAnnouncedKey: '',
  reactionCooldown: false,
  lastScoredCell: '',
  prevTotals: {}
};

function assignRandomColors(count) {
  const pool = [...PLAYER_COLORS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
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
  const res = [];
  const allFive = Array.of(0, 1, 2, 3, 4);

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
    const maxC = Math.max(...counts);
    if ((counts.includes(3) && counts.includes(2)) || maxC === 5) return allFive;
    return res;
  }

  if (categoryId === 'smallStraight') {
    const seqs = [Array.of(1, 2, 3, 4), Array.of(2, 3, 4, 5), Array.of(3, 4, 5, 6)];
    for (const nums of seqs) {
      if (nums.every(n => dice.includes(n))) {
        nums.forEach(n => res.push(dice.indexOf(n)));
        return res;
      }
    }
    return res;
  }

  if (categoryId === 'largeStraight') {
    const unique = [...new Set(dice)].sort((a, b) => a - b).join('');
    if (unique === '12345' || unique === '23456') return allFive;
    return res;
  }

  if (categoryId === 'yahtzee') {
    if (Math.max(...counts) === 5) return allFive;
    return res;
  }

  if (categoryId === 'chance') return allFive;
  return res;
}

function calculateScore(categoryId, dice) {
  const counts = new Array(7).fill(0);
  let sum = 0;
  for (const d of dice) { counts[d]++; sum += d; }
  const maxCount = Math.max(...counts);
  const uniqueSorted = [...new Set(dice)].sort((a, b) => a - b);

  switch (categoryId) {
    case 'ones': return counts[1] * 1;
    case 'twos': return counts[2] * 2;
    case 'threes': return counts[3] * 3;
    case 'fours': return counts[4] * 4;
    case 'fives': return counts[5] * 5;
    case 'sixes': return counts[6] * 6;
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
  const yBonus = player.yahtzeeBonus || 0;
  return { upperSum, bonus, lowerSum, yahtzeeBonus: yBonus, grandTotal: upperSum + bonus + lowerSum + yBonus };
}
