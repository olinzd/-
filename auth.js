const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAyMCMRsJSjFqPvwxZyQM8aiPwfABXO75w',
  authDomain: ['yacht-3187e', 'firebaseapp', 'com'].join('.'),
  databaseURL: 'https://' + ['yacht-3187e-default-rtdb', 'europe-west1', 'firebasedatabase', 'app'].join('.'),
  projectId: 'yacht-3187e'
};

if (!firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}

const rtdb = firebase.database();
const fbAuth = firebase.auth();

const authState = {
  user: null,
  profile: null,
  rewardedGameId: '',
  editingNick: false
};

function getXpForNextLevel(level) {
  return 200 + (Math.max(1, level) - 1) * 150;
}

function calcLevelProgress(totalXp) {
  let lvl = 1;
  let rem = Math.max(0, Math.floor(totalXp || 0));
  while (rem >= getXpForNextLevel(lvl)) {
    rem -= getXpForNextLevel(lvl);
    lvl++;
  }
  const need = getXpForNextLevel(lvl);
  return { level: lvl, currentXp: rem, neededXp: need, pct: Math.min(100, Math.round((rem / need) * 100)) };
}

function calculateOnlineRewards(score, rank, playerCount) {
  const n = Math.max(2, Math.min(8, playerCount));
  const playerMult = 1 + (n - 2) * 0.45;
  const rankMult = rank === 1 ? 1.0 : rank === 2 ? 0.75 : rank === 3 ? 0.5 : 0.25;

  const cleanScore = Math.max(0, Math.floor(score || 0));
  const evenScore = cleanScore % 2 === 0 ? cleanScore : cleanScore - 1;
  const earnedXp = Math.round((evenScore / 2) * rankMult * playerMult);
  const earnedMoney = Math.round(Math.floor(cleanScore / 25) * rankMult * playerMult);

  return { earnedXp, earnedMoney, playerMult, rankMult };
}

function countPlayerYahtzees(player) {
  if (!player || !player.scores || player.scores.yahtzee !== 50) return 0;
  return 1 + Math.floor((player.yahtzeeBonus || 0) / 100);
}

function renderProfileUI() {
  const navBtn = document.getElementById('btn-profile');
  const guestView = document.getElementById('profile-guest-view');
  const userView = document.getElementById('profile-user-view');
  const shopSection = document.getElementById('shop-section');
  const onlineNameWrap = document.getElementById('online-name-section');

  if (!authState.user || !authState.profile) {
    if (navBtn) {
      navBtn.textContent = 'ВОЙТИ';
      navBtn.className = 'btn btn-primary btn-sm profile-nav-btn';
    }
    if (guestView) {
      guestView.classList.remove('hidden');
      guestView.style.display = 'block';
    }
    if (userView) {
      userView.classList.add('hidden');
      userView.style.display = 'none';
    }
    if (shopSection) {
      shopSection.classList.add('hidden');
      shopSection.style.display = 'none';
    }
    if (onlineNameWrap) {
      onlineNameWrap.classList.remove('hidden');
      onlineNameWrap.style.display = 'block';
    }
    return;
  }

  const p = authState.profile;
  const prog = calcLevelProgress(p.xp || 0);
  const displayNick = p.nickname || authState.user.displayName || 'Игрок';

  if (navBtn) {
    navBtn.textContent = displayNick + ' • LVL ' + prog.level;
    navBtn.className = 'btn btn-secondary btn-sm profile-nav-btn';
  }
  if (guestView) {
    guestView.classList.add('hidden');
    guestView.style.display = 'none';
  }
  if (userView) {
    userView.classList.remove('hidden');
    userView.style.display = 'block';
  }
  if (shopSection) {
    shopSection.classList.remove('hidden');
    shopSection.style.display = 'block';
  }
  if (onlineNameWrap) {
    onlineNameWrap.classList.add('hidden');
    onlineNameWrap.style.display = 'none';
  }

  const shopBal = document.getElementById('shop-balance-val');
  if (shopBal) shopBal.textContent = (p.money || 0) + ' $';

  const avatar = document.getElementById('profile-avatar');
  if (avatar) avatar.src = authState.user.photoURL || 'logo.svg';

  const nickText = document.getElementById('profile-nickname-text');
  const nickInput = document.getElementById('profile-nickname-input');
  if (nickText) nickText.textContent = displayNick;
  if (nickInput && document.activeElement !== nickInput) nickInput.value = displayNick;

  const moneyBadge = document.getElementById('profile-money');
  if (moneyBadge) moneyBadge.textContent = (p.money || 0) + ' $';

  const lvlLbl = document.getElementById('profile-level-label');
  const xpLbl = document.getElementById('profile-xp-label');
  const xpFill = document.getElementById('profile-xp-fill');
  if (lvlLbl) lvlLbl.textContent = 'УРОВЕНЬ ' + prog.level;
  if (xpLbl) xpLbl.textContent = prog.currentXp + ' / ' + prog.neededXp + ' XP';
  if (xpFill) xpFill.style.width = prog.pct + '%';

  document.getElementById('stat-games').textContent = p.gamesPlayed || 0;
  document.getElementById('stat-wins').textContent = p.wins || 0;
  document.getElementById('stat-yahtzees').textContent = p.yahtzees || 0;
  document.getElementById('stat-record').textContent = p.highScore || 0;
}
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAyMCMRsJSjFqPvwxZyQM8aiPwfABXO75w',
  authDomain: ['yacht-3187e', 'firebaseapp', 'com'].join('.'),
  databaseURL: 'https://' + ['yacht-3187e-default-rtdb', 'europe-west1', 'firebasedatabase', 'app'].join('.'),
  projectId: 'yacht-3187e'
};

if (!firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}

const rtdb = firebase.database();
const fbAuth = firebase.auth();

const authState = {
  user: null,
  profile: null,
  rewardedGameId: '',
  editingNick: false
};

function getXpForNextLevel(level) {
  return 200 + (Math.max(1, level) - 1) * 150;
}

function calcLevelProgress(totalXp) {
  let lvl = 1;
  let rem = Math.max(0, Math.floor(totalXp || 0));
  while (rem >= getXpForNextLevel(lvl)) {
    rem -= getXpForNextLevel(lvl);
    lvl++;
  }
  const need = getXpForNextLevel(lvl);
  return { level: lvl, currentXp: rem, neededXp: need, pct: Math.min(100, Math.round((rem / need) * 100)) };
}

function calculateOnlineRewards(score, rank, playerCount) {
  const n = Math.max(2, Math.min(8, playerCount));
  const playerMult = 1 + (n - 2) * 0.45;
  const rankMult = rank === 1 ? 1.0 : rank === 2 ? 0.75 : rank === 3 ? 0.5 : 0.25;

  const cleanScore = Math.max(0, Math.floor(score || 0));
  const evenScore = cleanScore % 2 === 0 ? cleanScore : cleanScore - 1;
  const earnedXp = Math.round((evenScore / 2) * rankMult * playerMult);
  const earnedMoney = Math.round(Math.floor(cleanScore / 25) * rankMult * playerMult);

  return { earnedXp, earnedMoney, playerMult, rankMult };
}

function countPlayerYahtzees(player) {
  if (!player || !player.scores || player.scores.yahtzee !== 50) return 0;
  return 1 + Math.floor((player.yahtzeeBonus || 0) / 100);
}

function renderProfileUI() {
  const navBtn = document.getElementById('btn-profile');
  const guestView = document.getElementById('profile-guest-view');
  const userView = document.getElementById('profile-user-view');
  const shopSection = document.getElementById('shop-section');
  const onlineNameWrap = document.getElementById('online-name-section');

  if (!authState.user || !authState.profile) {
    if (navBtn) {
      navBtn.textContent = 'ВОЙТИ';
      navBtn.className = 'btn btn-primary btn-sm profile-nav-btn';
    }
    if (guestView) {
      guestView.classList.remove('hidden');
      guestView.style.display = 'block';
    }
    if (userView) {
      userView.classList.add('hidden');
      userView.style.display = 'none';
    }
    if (shopSection) {
      shopSection.classList.add('hidden');
      shopSection.style.display = 'none';
    }
    if (onlineNameWrap) {
      onlineNameWrap.classList.remove('hidden');
      onlineNameWrap.style.display = 'block';
    }
    return;
  }

  const p = authState.profile;
  const prog = calcLevelProgress(p.xp || 0);
  const displayNick = p.nickname || authState.user.displayName || 'Игрок';

  if (navBtn) {
    navBtn.textContent = displayNick + ' • LVL ' + prog.level;
    navBtn.className = 'btn btn-secondary btn-sm profile-nav-btn';
  }
  if (guestView) {
    guestView.classList.add('hidden');
    guestView.style.display = 'none';
  }
  if (userView) {
    userView.classList.remove('hidden');
    userView.style.display = 'block';
  }
  if (shopSection) {
    shopSection.classList.remove('hidden');
    shopSection.style.display = 'block';
  }
  if (onlineNameWrap) {
    onlineNameWrap.classList.add('hidden');
    onlineNameWrap.style.display = 'none';
  }

  const shopBal = document.getElementById('shop-balance-val');
  if (shopBal) shopBal.textContent = (p.money || 0) + ' $';

  const avatar = document.getElementById('profile-avatar');
  if (avatar) avatar.src = authState.user.photoURL || 'logo.svg';

  const nickText = document.getElementById('profile-nickname-text');
  const nickInput = document.getElementById('profile-nickname-input');
  if (nickText) nickText.textContent = displayNick;
  if (nickInput && document.activeElement !== nickInput) nickInput.value = displayNick;

  const moneyBadge = document.getElementById('profile-money');
  if (moneyBadge) moneyBadge.textContent = (p.money || 0) + ' $';

  const lvlLbl = document.getElementById('profile-level-label');
  const xpLbl = document.getElementById('profile-xp-label');
  const xpFill = document.getElementById('profile-xp-fill');
  if (lvlLbl) lvlLbl.textContent = 'УРОВЕНЬ ' + prog.level;
  if (xpLbl) xpLbl.textContent = prog.currentXp + ' / ' + prog.neededXp + ' XP';
  if (xpFill) xpFill.style.width = prog.pct + '%';

  document.getElementById('stat-games').textContent = p.gamesPlayed || 0;
  document.getElementById('stat-wins').textContent = p.wins || 0;
  document.getElementById('stat-yahtzees').textContent = p.yahtzees || 0;
  document.getElementById('stat-record').textContent = p.highScore || 0;
}
