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
async function loadOrCreateUserProfile(user) {
  const ref = rtdb.ref('users/' + user.uid);
  const snap = await ref.get();
  let data = snap.val();

  if (!data) {
    const cleanDefault = (user.displayName || 'Игрок').trim().slice(0, 16) || 'Игрок';
    data = {
      uid: user.uid,
      nickname: cleanDefault,
      photoURL: user.photoURL || '',
      xp: 0,
      money: 0,
      gamesPlayed: 0,
      wins: 0,
      yahtzees: 0,
      highScore: 0,
      inventory: {
        diceSkins: ['classic'],
        nickBgs: ['default'],
        nickEmojis: ['']
      },
      equipped: {
        diceSkin: 'classic',
        nickBg: 'default',
        nickEmoji: ''
      },
      createdAt: Date.now()
    };
    await ref.set(data);
  }
  authState.profile = data;
  renderProfileUI();
}

function toggleNicknameEdit(editing) {
  authState.editingNick = editing;
  const viewRow = document.getElementById('profile-nick-view-row');
  const editRow = document.getElementById('profile-nick-edit-row');
  if (viewRow) viewRow.classList.toggle('hidden', editing);
  if (editRow) editRow.classList.toggle('hidden', !editing);
  if (editing) {
    const input = document.getElementById('profile-nickname-input');
    if (input) { input.focus(); input.select(); }
  }
}

async function saveProfileNickname() {
  if (!authState.user || !authState.profile) return;
  const input = document.getElementById('profile-nickname-input');
  const raw = (input ? input.value : '').trim().slice(0, 16);
  if (!raw) {
    showToast('Введите никнейм (до 16 символов)');
    return;
  }
  authState.profile.nickname = raw;
  await rtdb.ref('users/' + authState.user.uid + '/nickname').set(raw);
  toggleNicknameEdit(false);
  renderProfileUI();
  showToast('Никнейм сохранён: ' + raw);
}

async function loginWithGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await fbAuth.signInWithPopup(provider);
    showToast('Вы вошли в аккаунт!');
  } catch (e) {
    if (e && e.code !== 'auth/popup-closed-by-user') {
      showToast('Ошибка входа: ' + (e.message || e.code));
    }
  }
}

async function logoutGoogle() {
  await fbAuth.signOut();
  authState.user = null;
  authState.profile = null;
  authState.editingNick = false;
  renderProfileUI();
  document.getElementById('modal-profile').classList.remove('active');
  showToast('Вы вышли из аккаунта');
}

async function grantOnlineMatchRewards(rankedPlayers) {
  const box = document.getElementById('match-rewards-box');
  if (box) {
    box.classList.add('hidden');
    box.innerHTML = '';
  }

  if (state.mode !== 'online' || !authState.user || !authState.profile) return;
  if (!net.lastGameId || authState.rewardedGameId === net.lastGameId) return;

  const me = rankedPlayers.find(p => p.peerId === net.myId);
  if (!me) return;

  authState.rewardedGameId = net.lastGameId;
  const rewards = calculateOnlineRewards(me.total, me.rank, rankedPlayers.length);
  const myPlayerObj = state.players.find(p => p.peerId === net.myId);
  const yahtzeesHit = countPlayerYahtzees(myPlayerObj);

  const p = authState.profile;
  const prevLvl = calcLevelProgress(p.xp || 0).level;

  p.xp = (p.xp || 0) + rewards.earnedXp;
  p.money = (p.money || 0) + rewards.earnedMoney;
  p.gamesPlayed = (p.gamesPlayed || 0) + 1;
  if (me.rank === 1) p.wins = (p.wins || 0) + 1;
  p.yahtzees = (p.yahtzees || 0) + yahtzeesHit;
  if (me.total > (p.highScore || 0)) p.highScore = me.total;

  const newLvl = calcLevelProgress(p.xp).level;
  await rtdb.ref('users/' + authState.user.uid).update({
    xp: p.xp,
    money: p.money,
    gamesPlayed: p.gamesPlayed,
    wins: p.wins,
    yahtzees: p.yahtzees,
    highScore: p.highScore
  }).catch(() => {});

  renderProfileUI();

  if (box) {
    box.classList.remove('hidden');
    const lvlUpHtml = newLvl > prevLvl ? '<div class="match-rewards-title">🎉 НОВЫЙ УРОВЕНЬ: ' + newLvl + '!</div>' : '';
    box.innerHTML =
      '<div class="match-rewards-title">НАГРАДА ЗА ПАРТИЮ (МЕСТО #' + me.rank + ')</div>' +
      '<div class="match-rewards-row"><span>Опыт:</span><strong>+' + rewards.earnedXp + ' XP</strong></div>' +
      '<div class="match-rewards-row"><span>Валюта:</span><strong>+' + rewards.earnedMoney + ' $</strong></div>' +
      lvlUpHtml;
  }
}

fbAuth.onAuthStateChanged(async (user) => {
  authState.user = user || null;
  if (user) {
    await loadOrCreateUserProfile(user);
  } else {
    authState.profile = null;
    renderProfileUI();
  }
});
