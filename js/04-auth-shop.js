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
  profileRef: null,
  rewardedGameId: '',
  editingNick: false
};

function isUserLoggedIn() {
  return Boolean(authState.user && authState.profile);
}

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

const FRIEND_ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789@#$%&*';

function generateRandomFriendCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += FRIEND_ID_CHARS.charAt(Math.floor(Math.random() * FRIEND_ID_CHARS.length));
  }
  return code;
}

async function ensureUserFriendCode(uid, currentCode) {
  if (currentCode && typeof currentCode === 'string' && currentCode.length === 6) {
    await rtdb.ref('friendCodes/' + currentCode).set(uid).catch(() => {});
    return currentCode;
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateRandomFriendCode();
    const snap = await rtdb.ref('friendCodes/' + candidate).get();
    if (!snap.exists()) {
      await rtdb.ref('friendCodes/' + candidate).set(uid).catch(() => {});
      await rtdb.ref('users/' + uid + '/friendCode').set(candidate).catch(() => {});
      return candidate;
    }
  }
  return generateRandomFriendCode();
}

function setUserPresenceStatus(statusStr) {
  if (!authState.user) return;
  const uid = authState.user.uid;
  const presRef = rtdb.ref('users/' + uid + '/presence');
  presRef.set(statusStr).catch(() => {});
  presRef.onDisconnect().set('offline');
}

function updateShopAccessLock() {
  const logged = isUserLoggedIn();
  const pcShopBtn = document.getElementById('btn-pc-shop-tab');
  const iosShopBtn = document.getElementById('btn-ios-shop-tab');

  if (pcShopBtn) {
    pcShopBtn.classList.toggle('shop-locked', !logged);
    pcShopBtn.setAttribute('aria-disabled', String(!logged));
    pcShopBtn.textContent = logged ? 'МАГАЗИН' : '🔒 МАГАЗИН';
  }
  if (iosShopBtn) {
    iosShopBtn.classList.toggle('shop-locked', !logged);
    iosShopBtn.setAttribute('aria-disabled', String(!logged));
    const ico = iosShopBtn.querySelector('.ios-nav-ico');
    if (ico) ico.textContent = logged ? '🛒' : '🔒';
  }

  const shopView = document.getElementById('view-shop');
  if (!logged && shopView && shopView.classList.contains('active')) {
    if (typeof switchHubTab === 'function') switchHubTab('profile');
  }
}

function renderProfileUI() {
  const logged = isUserLoggedIn();
  const pcNavBtn = document.getElementById('btn-pc-profile');
  const pcProfileTab = document.getElementById('btn-pc-profile-tab');
  const iosProfileLbl = document.getElementById('ios-profile-lbl');
  const onlineNameWrap = document.getElementById('online-name-section');

  updateShopAccessLock();

  if (!logged) {
    if (pcNavBtn) {
      pcNavBtn.textContent = 'ВОЙТИ';
      pcNavBtn.className = 'btn btn-primary btn-sm profile-nav-btn';
    }
    if (pcProfileTab) pcProfileTab.textContent = 'ВХОД';
    if (iosProfileLbl) iosProfileLbl.textContent = 'Войти';
    onlineNameWrap?.classList.remove('hidden');

    if (document.getElementById('view-profile')?.classList.contains('active')) {
      if (typeof switchHubTab === 'function') switchHubTab('profile');
    }
    if (typeof renderBattlepassUI === 'function') renderBattlepassUI();
    if (typeof renderDailyQuestsUI === 'function') renderDailyQuestsUI();
    return;
  }

  const p = authState.profile;
  const prog = calcLevelProgress(p.xp || 0);
  const displayNick = p.nickname || authState.user.displayName || 'Игрок';
  if (pcNavBtn) {
    pcNavBtn.textContent = displayNick + ' • LVL ' + prog.level;
    pcNavBtn.className = 'btn btn-secondary btn-sm profile-nav-btn';
  }
  if (pcProfileTab) pcProfileTab.textContent = 'ПРОФИЛЬ';
  if (iosProfileLbl) iosProfileLbl.textContent = 'Профиль';
  onlineNameWrap?.classList.add('hidden');

  if (document.getElementById('view-guest-auth')?.classList.contains('active')) {
    if (typeof switchHubTab === 'function') switchHubTab('profile');
  }

  const codeEl = document.getElementById('profile-friend-code');
  if (codeEl) codeEl.textContent = p.friendCode || '------';

  const balStr = (p.money || 0) + ' $';
  const shopBal1 = document.getElementById('shop-balance-val');
  const shopBal2 = document.getElementById('pc-shop-balance-val');
  if (shopBal1) shopBal1.textContent = balStr;
  if (shopBal2) shopBal2.textContent = balStr;

  const nickText = document.getElementById('profile-nickname-text');
  const nickInput = document.getElementById('profile-nickname-input');
  if (nickText) nickText.textContent = displayNick;
  if (nickInput && document.activeElement !== nickInput) nickInput.value = displayNick;

  const moneyBadge = document.getElementById('profile-money');
  if (moneyBadge) moneyBadge.textContent = balStr;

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

  if (typeof updateHotbarLabels === 'function') updateHotbarLabels();
  if (typeof renderBattlepassUI === 'function') renderBattlepassUI();
  if (typeof renderDailyQuestsUI === 'function') renderDailyQuestsUI();
  if (typeof renderFriendsSectionUI === 'function') renderFriendsSectionUI();

  const spinBtn = document.getElementById('btn-spin-case');
  const luckBtn = document.getElementById('btn-open-luck-picker');
  const hasMoney = (p.money || 0) >= (typeof CASE_PRICE !== 'undefined' ? CASE_PRICE : 100);
  if (spinBtn && typeof isCaseSpinning !== 'undefined' && !isCaseSpinning) {
    spinBtn.disabled = !hasMoney;
  }
  if (luckBtn && typeof isCaseSpinning !== 'undefined' && !isCaseSpinning) {
    luckBtn.disabled = !hasMoney;
  }
}

function subscribeUserProfile(user) {
  if (authState.profileRef) {
    authState.profileRef.off();
    authState.profileRef = null;
  }

  setUserPresenceStatus('online');
  const ref = rtdb.ref('users/' + user.uid);
  authState.profileRef = ref;

  ref.on('value', async (snap) => {
    let data = snap.val();
    if (!data) {
      const cleanDefault = (user.displayName || 'Игрок').trim().slice(0, 16) || 'Игрок';
      const newCode = await ensureUserFriendCode(user.uid, '');
      data = {
        uid: user.uid,
        friendCode: newCode,
        nickname: cleanDefault,
        photoURL: user.photoURL || '',
        xp: 0,
        money: 0,
        gamesPlayed: 0,
        wins: 0,
        yahtzees: 0,
        highScore: 0,
        ownedItems: [],
        specialVariants: {},
        luckCharges: { rare: 0, elite: 0, exceptional: 0, legendary: 0 },
        equipped: { diceSkin: 'classic', nickEffect: 'default', nickEmoji: '' },
        battlepass: { owned: false, xp: 0, claimedFree: {}, claimedPrem: {} },
        friends: {},
        friendRequests: {},
        roomInvite: null,
        tradeOffer: null,
        createdAt: Date.now()
      };
      await ref.set(data);
      return;
    }

    if (!data.friendCode || data.friendCode.length !== 6) {
      data.friendCode = await ensureUserFriendCode(user.uid, data.friendCode);
    } else {
      rtdb.ref('friendCodes/' + data.friendCode).set(user.uid).catch(() => {});
    }
    if (!data.equipped) data.equipped = { diceSkin: 'classic', nickEffect: 'default', nickEmoji: '' };
    if (!data.luckCharges) data.luckCharges = { rare: 0, elite: 0, exceptional: 0, legendary: 0 };
    if (!data.battlepass) data.battlepass = { owned: false, xp: 0, claimedFree: {}, claimedPrem: {} };

    authState.profile = data;
    if (typeof checkAndRefreshDailyQuests === 'function') checkAndRefreshDailyQuests();
    if (typeof handleIncomingSocialAlerts === 'function') handleIncomingSocialAlerts(data);
    renderProfileUI();
  });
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
  if (!isUserLoggedIn()) return;
  const input = document.getElementById('profile-nickname-input');
  const raw = (input ? input.value : '').trim().slice(0, 16);
  if (!raw) {
    showToast('Введите никнейм (до 16 символов)');
    return;
  }
  await rtdb.ref('users/' + authState.user.uid + '/nickname').set(raw);
  toggleNicknameEdit(false);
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
  if (authState.user) {
    await rtdb.ref('users/' + authState.user.uid + '/presence').set('offline').catch(() => {});
  }
  if (authState.profileRef) {
    authState.profileRef.off();
    authState.profileRef = null;
  }
  await fbAuth.signOut();
  authState.user = null;
  authState.profile = null;
  authState.editingNick = false;
  renderProfileUI();
  if (typeof switchHubTab === 'function') switchHubTab('profile');
  showToast('Вы вышли из аккаунта');
}

async function grantOnlineMatchRewards(rankedPlayers) {
  const box = document.getElementById('match-rewards-box');
  if (box) {
    box.classList.add('hidden');
    box.innerHTML = '';
  }

  if (state.mode !== 'online' || !isUserLoggedIn()) return;
  if (!net.lastGameId || authState.rewardedGameId === net.lastGameId) return;

  const me = rankedPlayers.find(p => p.peerId === net.myId);
  if (!me) return;

  authState.rewardedGameId = net.lastGameId;
  const rewards = calculateOnlineRewards(me.total, me.rank, rankedPlayers.length);
  const myPlayerObj = state.players.find(p => p.peerId === net.myId);
  const yahtzeesHit = countPlayerYahtzees(myPlayerObj);

  const p = authState.profile;
  const prevLvl = calcLevelProgress(p.xp || 0).level;

  const nextXp = (p.xp || 0) + rewards.earnedXp;
  const nextMoney = (p.money || 0) + rewards.earnedMoney;
  const nextGames = (p.gamesPlayed || 0) + 1;
  const nextWins = (p.wins || 0) + (me.rank === 1 ? 1 : 0);
  const nextYahtzees = (p.yahtzees || 0) + yahtzeesHit;
  const nextHigh = me.total > (p.highScore || 0) ? me.total : (p.highScore || 0);

  // За выигранные партии мультиплеера начисляем BP XP в том же объёме, что и обычный XP
  const curBpXp = (p.battlepass && p.battlepass.xp) ? p.battlepass.xp : 0;
  const earnedBpXp = me.rank === 1 ? rewards.earnedXp : 0;

  const newLvl = calcLevelProgress(nextXp).level;
  await rtdb.ref('users/' + authState.user.uid).update({
    xp: nextXp,
    money: nextMoney,
    gamesPlayed: nextGames,
    wins: nextWins,
    yahtzees: nextYahtzees,
    highScore: nextHigh,
    'battlepass/xp': curBpXp + earnedBpXp
  }).catch(() => {});

  if (typeof trackDailyQuestEvent === 'function') {
    trackDailyQuestEvent('play_online', 1);
    trackDailyQuestEvent('total_points', me.total);
    if (me.rank === 1) trackDailyQuestEvent('win_online', 1);
    if (me.total >= 225) trackDailyQuestEvent('score_225', 1);
    if (myPlayerObj && getPlayerTotals(myPlayerObj).upperSum >= 63) {
      trackDailyQuestEvent('upper_63', 1);
    }
  }

  if (box) {
    box.classList.remove('hidden');
    const lvlUpHtml = newLvl > prevLvl ? '<div class="match-rewards-title">🎉 НОВЫЙ УРОВЕНЬ: ' + newLvl + '!</div>' : '';
    const bpRowHtml = earnedBpXp > 0
      ? '<div class="match-rewards-row"><span>Опыт Батлпасса:</span><strong>+' + earnedBpXp + ' BP XP</strong></div>'
      : '';
    box.innerHTML =
      '<div class="match-rewards-title">НАГРАДА ЗА ПАРТИЮ (МЕСТО #' + me.rank + ')</div>' +
      '<div class="match-rewards-row"><span>Опыт:</span><strong>+' + rewards.earnedXp + ' XP</strong></div>' +
      '<div class="match-rewards-row"><span>Валюта:</span><strong>+' + rewards.earnedMoney + ' $</strong></div>' +
      bpRowHtml +
      lvlUpHtml;
  }
}

fbAuth.onAuthStateChanged((user) => {
  authState.user = user || null;
  if (user) {
    subscribeUserProfile(user);
  } else {
    if (authState.profileRef) {
      authState.profileRef.off();
      authState.profileRef = null;
    }
    authState.profile = null;
    renderProfileUI();
  }
});

