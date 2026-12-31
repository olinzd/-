const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAyMCMRsJSjFqPvwxZyQM8aiPwfABXO75w',
  authDomain: Array.of('yacht-3187e', 'firebaseapp', 'com').join('.'),
  databaseURL: 'https://' + Array.of('yacht-3187e-default-rtdb', 'europe-west1', 'firebasedatabase', 'app').join('.'),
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

const FRIEND_ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function isValidFirebaseKey(str) {
  return typeof str === 'string' && /^[A-Z0-9]{6}$/.test(str);
}

function generateRandomFriendCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += FRIEND_ID_CHARS.charAt(Math.floor(Math.random() * FRIEND_ID_CHARS.length));
  }
  return code;
}

async function ensureUserFriendCode(uid, currentCode) {
  if (isValidFirebaseKey(currentCode)) {
    rtdb.ref('friendCodes/' + currentCode).set(uid).catch(() => {});
    return currentCode;
  }
  const candidate = generateRandomFriendCode();
  await rtdb.ref('users/' + uid + '/friendCode').set(candidate).catch(() => {});
  rtdb.ref('friendCodes/' + candidate).set(uid).catch(() => {});
  return candidate;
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

function updateActiveGameBadges(count) {
  window._awayActiveRoomsCount = Math.max(0, Number(count) || 0);
  if (typeof refreshProfileCombinedBadge === 'function') {
    refreshProfileCombinedBadge();
    return;
  }
  const show = count > 0;
  Array.of('pc-profile-active-badge', 'ios-profile-active-badge').forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(count);
    el.classList.toggle('hidden', !show);
  });
}

async function renderProfileActiveGames() {
  const box = document.getElementById('profile-active-games-box');
  const list = document.getElementById('profile-active-games-list');
  if (!box || !list) return;

  if (!isUserLoggedIn() || !authState.profile.activeRooms) {
    box.classList.add('hidden');
    list.innerHTML = '';
    updateActiveGameBadges(0);
    return;
  }

  const myUid = authState.user.uid;
  const entries = Object.values(authState.profile.activeRooms || {});
  const validRooms = Array.of();
  let awayCount = 0;

  for (const item of entries) {
    if (!item || !item.code) continue;
    const code = String(item.code);
    try {
      const snap = await rtdb.ref('rooms/' + code).get();
      if (!snap.exists()) {
        rtdb.ref('users/' + myUid + '/activeRooms/' + code).remove().catch(() => {});
        continue;
      }
      const rData = snap.val() || {};
      const gsPlayers = (rData.gameState && Array.isArray(rData.gameState.players)) ? rData.gameState.players : Array.of();
      const inMembers = Boolean(rData.members && rData.members[myUid]);
      const inGame = (rData.status === 'playing' || rData.status === 'chaos_intro') && gsPlayers.some(pl => pl && pl.peerId === myUid);

      if (!inMembers && !inGame) {
        rtdb.ref('users/' + myUid + '/activeRooms/' + code).remove().catch(() => {});
        continue;
      }

      const isPlayingNow = Boolean(document.getElementById('screen-game')?.classList.contains('active')) && net.roomCode === code;
      const isInLobbyNow = Boolean(document.getElementById('modal-mode-setup')?.classList.contains('active')) && net.roomCode === code;
      if (!isPlayingNow && !isInLobbyNow) {
        awayCount++;
      }

      validRooms.push({
        code,
        status: rData.status || 'lobby',
        round: (rData.gameState && rData.gameState.round) ? rData.gameState.round : 1,
        playersCount: inGame ? gsPlayers.length : Object.keys(rData.members || {}).length
      });
    } catch (e) {}
  }

  updateActiveGameBadges(awayCount);

  if (validRooms.length === 0) {
    box.classList.add('hidden');
    list.innerHTML = '';
    return;
  }

  list.innerHTML = '';
  validRooms.forEach(rm => {
    const row = document.createElement('div');
    row.className = 'friend-row';
    const statusTxt = rm.status === 'playing' ? ('Партия • Раунд ' + rm.round + '/13') : ('Лобби • Игроков: ' + rm.playersCount);
    row.innerHTML =
      '<div class="friend-info">' +
        '<span class="friend-status-dot in_game"></span>' +
        '<div class="friend-name-col">' +
          '<span class="friend-name">Комната #' + rm.code + '</span>' +
          '<span class="friend-state-txt">' + statusTxt + '</span>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-primary btn-sm">ПОДКЛЮЧИТЬСЯ</button>';

    row.querySelector('button')?.addEventListener('click', () => {
      if (typeof openModeSetup === 'function') openModeSetup('online');
      if (typeof joinOnlineRoom === 'function') joinOnlineRoom(rm.code);
    });
    list.appendChild(row);
  });

  box.classList.remove('hidden');
}

function renderProfileUI() {
  const logged = isUserLoggedIn();
  const pcNavBtn = document.getElementById('btn-pc-profile');
  const pcProfileTabLbl = document.getElementById('pc-profile-tab-lbl');
  const iosProfileLbl = document.getElementById('ios-profile-lbl');
  const onlineNameWrap = document.getElementById('online-name-section');

  updateShopAccessLock();

  if (!logged) {
    if (pcNavBtn) {
      pcNavBtn.textContent = 'ВОЙТИ';
      pcNavBtn.className = 'btn btn-primary btn-sm profile-nav-btn';
    }
    if (pcProfileTabLbl) pcProfileTabLbl.textContent = 'ВХОД';
    if (iosProfileLbl) iosProfileLbl.textContent = 'Войти';
    onlineNameWrap?.classList.remove('hidden');
    updateActiveGameBadges(0);

    if (document.getElementById('view-profile')?.classList.contains('active')) {
      if (typeof switchHubTab === 'function') switchHubTab('profile');
    }
    if (typeof renderBattlepassUI === 'function') renderBattlepassUI();
    if (typeof renderDailyQuestsUI === 'function') renderDailyQuestsUI();
    if (typeof updateTradesNavButtons === 'function') updateTradesNavButtons();
    renderProfileActiveGames();
    return;
  }

  const p = authState.profile;
  const prog = calcLevelProgress(p.xp || 0);
  const displayNick = p.nickname || authState.user.displayName || 'Игрок';
  if (pcNavBtn) {
    pcNavBtn.textContent = displayNick + ' • LVL ' + prog.level;
    pcNavBtn.className = 'btn btn-secondary btn-sm profile-nav-btn';
  }
  if (pcProfileTabLbl) pcProfileTabLbl.textContent = 'ПРОФИЛЬ';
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
  if (typeof updateTradesNavButtons === 'function') updateTradesNavButtons();
  renderProfileActiveGames();

  const spinBtn = document.getElementById('btn-spin-case');
  const luckBtn = document.getElementById('btn-open-luck-picker');
  const hasMoney = (p.money || 0) >= (typeof CASE_PRICE !== 'undefined' ? CASE_PRICE : 100);
  if (spinBtn && typeof isCaseSpinning !== 'undefined' && !isCaseSpinning) spinBtn.disabled = !hasMoney;
  if (luckBtn && typeof isCaseSpinning !== 'undefined' && !isCaseSpinning) luckBtn.disabled = !hasMoney;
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
        ownedItems: Array.of(),
        specialVariants: {},
        luckCharges: { rare: 0, elite: 0, exceptional: 0, legendary: 0 },
        equipped: { diceSkin: 'classic', nickEffect: 'default', nickEmoji: '' },
        battlepass: { owned: false, xp: 0, claimedFree: {}, claimedPrem: {} },
        friends: {},
        friendRequests: {},
        activeRoom: null,
        activeRooms: {},
        roomInvite: null,
        tradeOffers: {},
        createdAt: Date.now()
      };
      await ref.set(data);
      return;
    }

    if (!isValidFirebaseKey(data.friendCode)) {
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
