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
  editingNick: false,
  questTimerHandle: null,
  friendCache: {}
};

function isUserLoggedIn() {
  return Boolean(authState.user && authState.profile);
}

function hasActiveBattlepass(profile = authState.profile) {
  return Boolean(profile && profile.battlepass && profile.battlepass.owned);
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
  const bpMult = hasActiveBattlepass() ? 1.35 : 1.0;

  const cleanScore = Math.max(0, Math.floor(score || 0));
  const evenScore = cleanScore % 2 === 0 ? cleanScore : cleanScore - 1;
  const earnedXp = Math.round((evenScore / 2) * rankMult * playerMult * bpMult);
  const earnedMoney = Math.round(Math.floor(cleanScore / 25) * rankMult * playerMult * bpMult);

  return { earnedXp, earnedMoney, playerMult, rankMult, bpMult };
}

function countPlayerYahtzees(player) {
  if (!player || !player.scores || player.scores.yahtzee !== 50) return 0;
  return 1 + Math.floor((player.yahtzeeBonus || 0) / 100);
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
    document.getElementById('daily-quests-home-wrap')?.classList.add('hidden');

    if (document.getElementById('view-profile')?.classList.contains('active')) {
      if (typeof switchHubTab === 'function') switchHubTab('profile');
    }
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
  renderDailyQuestsUI();
  renderBattlepassUI();
  renderFriendsSectionUI();

  const spinBtn = document.getElementById('btn-spin-case');
  if (spinBtn && typeof isCaseSpinning !== 'undefined' && !isCaseSpinning) {
    spinBtn.disabled = (p.money || 0) < (typeof CASE_PRICE !== 'undefined' ? CASE_PRICE : 100);
  }
}

function setupUserOnlinePresence(uid) {
  if (!uid) return;
  const statusRef = rtdb.ref('users/' + uid + '/online');
  statusRef.set(true).catch(() => {});
  statusRef.onDisconnect().set(false);
}

function subscribeUserProfile(user) {
  if (authState.profileRef) {
    authState.profileRef.off();
    authState.profileRef = null;
  }

  setupUserOnlinePresence(user.uid);
  const ref = rtdb.ref('users/' + user.uid);
  authState.profileRef = ref;

  ref.on('value', async (snap) => {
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
        ownedItems: [],
        specialVariants: {},
        equipped: {
          diceSkin: 'classic',
          nickEffect: 'default',
          nickEmoji: ''
        },
        battlepass: { owned: false, xp: 0, claimed: {} },
        friends: {},
        friendRequests: {},
        roomInvite: null,
        tradeOffer: null,
        createdAt: Date.now()
      };
      await ref.set(data);
      return;
    }
    if (!data.equipped) data.equipped = { diceSkin: 'classic', nickEffect: 'default', nickEmoji: '' };
    if (!data.battlepass) data.battlepass = { owned: false, xp: 0, claimed: {} };
    if (!data.battlepass.claimed) data.battlepass.claimed = {};

    authState.profile = data;
    checkAndRefreshDailyQuests();
    handleIncomingSocialAlerts(data);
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
    await rtdb.ref('users/' + authState.user.uid + '/online').set(false).catch(() => {});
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
  const earnedBpXp = 100 + (me.rank === 1 ? 80 : 30);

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

  trackDailyQuestEvent('play_match', 1);
  if (me.rank === 1) trackDailyQuestEvent('win_online', 1);
  if (me.total >= 200) trackDailyQuestEvent('score_200', 1);

  if (box) {
    box.classList.remove('hidden');
    const bpTag = rewards.bpMult > 1 ? ' (БП x1.35)' : '';
    const lvlUpHtml = newLvl > prevLvl ? '<div class="match-rewards-title">🎉 НОВЫЙ УРОВЕНЬ: ' + newLvl + '!</div>' : '';
    box.innerHTML =
      '<div class="match-rewards-title">НАГРАДА ЗА ПАРТИЮ (МЕСТО #' + me.rank + ')' + bpTag + '</div>' +
      '<div class="match-rewards-row"><span>Опыт:</span><strong>+' + rewards.earnedXp + ' XP</strong></div>' +
      '<div class="match-rewards-row"><span>Валюта:</span><strong>+' + rewards.earnedMoney + ' $</strong></div>' +
      '<div class="match-rewards-row"><span>Опыт Батлпасса:</span><strong>+' + earnedBpXp + ' BP XP</strong></div>' +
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

const DAILY_QUEST_POOL = [
  { id: 'q_fullhouse', type: 'combo_fullHouse', title: 'Соберите Фулл-хаус', target: 1, money: 45, xp: 90 },
  { id: 'q_straight', type: 'combo_straight', title: 'Соберите Малый или Большой стрит', target: 2, money: 55, xp: 110 },
  { id: 'q_yahtzee', type: 'combo_yahtzee', title: 'Выбросите Яхту (5 одинаковых)', target: 1, money: 100, xp: 200 },
  { id: 'q_play2', type: 'play_match', title: 'Сыграйте 2 онлайн-партии', target: 2, money: 50, xp: 100 },
  { id: 'q_win1', type: 'win_online', title: 'Победите в онлайн-матче', target: 1, money: 75, xp: 150 },
  { id: 'q_score200', type: 'score_200', title: 'Наберите 200+ очков за партию', target: 1, money: 65, xp: 130 }
];

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function getMsUntilNextUtcDay() {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  return Math.max(0, next - now.getTime());
}

function formatCountdown(ms) {
  const totalSec = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return h + ':' + m + ':' + s;
}

async function checkAndRefreshDailyQuests() {
  if (!isUserLoggedIn()) return;
  const today = getTodayDateKey();
  const dq = authState.profile.dailyQuests;
  if (dq && dq.date === today && Array.isArray(dq.items) && dq.items.length === 3) return;

  const shuffled = [...DAILY_QUEST_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
  const items = shuffled.map(q => ({
    id: q.id, type: q.type, title: q.title, target: q.target,
    money: q.money, xp: q.xp, progress: 0, claimed: false
  }));
  await rtdb.ref('users/' + authState.user.uid + '/dailyQuests').set({ date: today, items }).catch(() => {});
}

async function trackDailyQuestEvent(eventType, amount = 1) {
  if (!isUserLoggedIn() || !authState.profile.dailyQuests) return;
  const dq = authState.profile.dailyQuests;
  if (dq.date !== getTodayDateKey() || !Array.isArray(dq.items)) return;

  let changed = false;
  const nextItems = dq.items.map(q => {
    if (q.type === eventType && !q.claimed && q.progress < q.target) {
      changed = true;
      return Object.assign({}, q, { progress: Math.min(q.target, (q.progress || 0) + amount) });
    }
    return q;
  });

  if (changed) {
    await rtdb.ref('users/' + authState.user.uid + '/dailyQuests/items').set(nextItems).catch(() => {});
  }
}

async function claimDailyQuestReward(idx) {
  if (!isUserLoggedIn() || !authState.profile.dailyQuests) return;
  const p = authState.profile;
  const items = [...(p.dailyQuests.items || [])];
  const q = items[idx];
  if (!q || q.claimed || q.progress < q.target) return;

  items[idx] = Object.assign({}, q, { claimed: true });
  const curBpXp = (p.battlepass && p.battlepass.xp) ? p.battlepass.xp : 0;

  await rtdb.ref('users/' + authState.user.uid).update({
    money: (p.money || 0) + q.money,
    xp: (p.xp || 0) + q.xp,
    'battlepass/xp': curBpXp + 60,
    'dailyQuests/items': items
  }).catch(() => {});

  sound.combo();
  showToast('Награда получена: +' + q.money + ' $ и +' + q.xp + ' XP');
}

function renderDailyQuestsUI() {
  const wrap = document.getElementById('daily-quests-home-wrap');
  if (!wrap) return;
  if (!isUserLoggedIn() || !authState.profile.dailyQuests) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  const items = authState.profile.dailyQuests.items || [];
  wrap.innerHTML =
    '<div class="quests-header">' +
      '<h2 class="quests-title">📋 ЕЖЕДНЕВНЫЕ ЗАДАНИЯ</h2>' +
      '<span class="quests-timer-pill">Обновление через: <strong id="quests-countdown-val">' + formatCountdown(getMsUntilNextUtcDay()) + '</strong></span>' +
    '</div>' +
    '<div class="quests-grid" id="daily-quests-grid"></div>';

  const grid = wrap.querySelector('#daily-quests-grid');
  items.forEach((q, idx) => {
    const done = q.progress >= q.target;
    const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
    const card = document.createElement('div');
    card.className = 'quest-card' + (q.claimed ? ' is-claimed' : (done ? ' is-ready' : ''));

    const actionHtml = q.claimed
      ? '<span class="badge">✓ ПОЛУЧЕНО</span>'
      : (done
          ? '<button type="button" class="btn btn-primary btn-sm" data-claim-q="' + idx + '">ЗАБРАТЬ</button>'
          : '<span class="quest-prog-txt">' + q.progress + ' / ' + q.target + '</span>');

    card.innerHTML =
      '<div class="quest-top">' +
        '<span class="quest-name">' + q.title + '</span>' +
        '<span class="quest-rewards">+' + q.money + ' $ • +' + q.xp + ' XP</span>' +
      '</div>' +
      '<div class="quest-bar-wrap"><div class="quest-bar-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="quest-footer">' +
        '<span class="quest-prog-txt">Прогресс: ' + q.progress + '/' + q.target + '</span>' +
        actionHtml +
      '</div>';
    grid.appendChild(card);
  });

  grid.querySelectorAll('[data-claim-q]').forEach(btn => {
    btn.addEventListener('click', () => claimDailyQuestReward(Number(btn.dataset.claimQ)));
  });

  if (!authState.questTimerHandle) {
    authState.questTimerHandle = setInterval(() => {
      const el = document.getElementById('quests-countdown-val');
      if (el) el.textContent = formatCountdown(getMsUntilNextUtcDay());
    }, 1000);
  }
}

const BATTLEPASS_PRICE = 350;
const BATTLEPASS_XP_PER_TIER = 250;
const BATTLEPASS_TIERS = [
  { tier: 1, type: 'money', amount: 120, name: '120 $', icon: '💵' },
  { tier: 2, type: 'item', itemId: 'em_clover', name: 'Статус – Удача', icon: '🍀' },
  { tier: 3, type: 'money', amount: 200, name: '200 $', icon: '💰' },
  { tier: 4, type: 'item', itemId: 'fx_aurora', name: 'Эффект – Северное сияние', icon: '🌌' },
  { tier: 5, type: 'item', itemId: 'dice_crystal', name: 'Кости – Кристалл', icon: '💎' }
];

async function buyBattlepass() {
  if (!isUserLoggedIn() || hasActiveBattlepass()) return;
  const p = authState.profile;
  if ((p.money || 0) < BATTLEPASS_PRICE) {
    showToast('Недостаточно валюты (нужно ' + BATTLEPASS_PRICE + ' $)');
    return;
  }
  await rtdb.ref('users/' + authState.user.uid).update({
    money: (p.money || 0) - BATTLEPASS_PRICE,
    'battlepass/owned': true
  }).catch(() => {});
  sound.yahtzee();
  launchConfetti();
  showToast('👑 Батлпасс активирован! Включены бустеры и удача в кейсах!');
}

async function claimBattlepassTier(tierObj) {
  if (!isUserLoggedIn() || !hasActiveBattlepass()) return;
  const p = authState.profile;
  const bp = p.battlepass || {};
  const unlockedTier = Math.floor((bp.xp || 0) / BATTLEPASS_XP_PER_TIER) + 1;
  if (unlockedTier < tierObj.tier || (bp.claimed && bp.claimed[tierObj.tier])) return;

  const updates = { ['battlepass/claimed/' + tierObj.tier]: true };
  if (tierObj.type === 'money') {
    updates.money = (p.money || 0) + tierObj.amount;
  } else if (tierObj.type === 'item') {
    const owned = Array.isArray(p.ownedItems) ? p.ownedItems : [];
    if (!owned.includes(tierObj.itemId)) updates.ownedItems = [...owned, tierObj.itemId];
  }
  await rtdb.ref('users/' + authState.user.uid).update(updates).catch(() => {});
  sound.combo();
  showToast('Награда Батлпасса получена: ' + tierObj.name);
}

function renderBattlepassUI() {
  const sec = document.getElementById('battlepass-section');
  if (!sec || !isUserLoggedIn()) return;
  const bp = authState.profile.battlepass || {};
  const owned = Boolean(bp.owned);
  const bpXp = bp.xp || 0;
  const curTier = Math.min(BATTLEPASS_TIERS.length, Math.floor(bpXp / BATTLEPASS_XP_PER_TIER) + 1);
  const tierRem = bpXp % BATTLEPASS_XP_PER_TIER;
  const pct = Math.min(100, Math.round((tierRem / BATTLEPASS_XP_PER_TIER) * 100));

  const btnHtml = owned
    ? '<span class="badge" style="background:rgba(34,197,94,0.2);color:#4ADE80;">✓ АКТИВЕН</span>'
    : '<button type="button" id="btn-buy-bp" class="btn btn-primary btn-sm">КУПИТЬ ЗА ' + BATTLEPASS_PRICE + ' $</button>';

  sec.innerHTML =
    '<div class="bp-header">' +
      '<div class="bp-title-wrap">' +
        '<h3 class="bp-title">👑 СЕЗОННЫЙ БАТЛПАСС</h3>' +
        '<div class="bp-perks-row">' +
          '<span class="bp-perk-badge">⚡ x1.35 XP и $ за матчи</span>' +
          '<span class="bp-perk-badge">🍀 Удача в кейсах (без базовых)</span>' +
        '</div>' +
      '</div>' + btnHtml +
    '</div>' +
    '<div class="bp-xp-row">' +
      '<span class="bp-lvl-pill">УРОВЕНЬ ' + curTier + ' / ' + BATTLEPASS_TIERS.length + '</span>' +
      '<div class="mc-xp-bar" style="flex:1;"><div class="mc-xp-fill" style="width:' + pct + '%"></div></div>' +
      '<span class="mc-xp-text">' + tierRem + ' / ' + BATTLEPASS_XP_PER_TIER + ' BP XP</span>' +
    '</div>' +
    '<div class="bp-track-scroll" id="bp-track-list"></div>';

  sec.querySelector('#btn-buy-bp')?.addEventListener('click', buyBattlepass);
  const track = sec.querySelector('#bp-track-list');
  BATTLEPASS_TIERS.forEach(t => {
    const isUnlocked = owned && curTier >= t.tier;
    const isClaimed = Boolean(bp.claimed && bp.claimed[t.tier]);
    const card = document.createElement('div');
    card.className = 'bp-tier-card' + (isUnlocked ? ' unlocked' : '') + (isClaimed ? ' claimed' : '');
    const act = isClaimed
      ? '<span class="badge">✓</span>'
      : (isUnlocked ? '<button type="button" class="btn btn-primary btn-sm" data-bp-tier="' + t.tier + '">ЗАБРАТЬ</button>' : '<span class="badge">🔒 Ур.' + t.tier + '</span>');
    card.innerHTML =
      '<span class="bp-tier-num">УРОВЕНЬ ' + t.tier + '</span>' +
      '<div class="bp-tier-icon">' + t.icon + '</div>' +
      '<div class="bp-tier-name">' + t.name + '</div>' + act;
    card.querySelector('[data-bp-tier]')?.addEventListener('click', () => claimBattlepassTier(t));
    track.appendChild(card);
  });
}

async function sendFriendRequest(targetUid) {
  if (!isUserLoggedIn() || !targetUid || targetUid === authState.user.uid) return;
  const myUid = authState.user.uid;
  const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
  await rtdb.ref('users/' + targetUid + '/friendRequests/' + myUid).set({
    uid: myUid, name: myNick, ts: Date.now()
  }).catch(() => {});
  showToast('Заявка в друзья отправлена!');
}

async function acceptFriendRequest(fromUid) {
  if (!isUserLoggedIn() || !fromUid) return;
  const myUid = authState.user.uid;
  await rtdb.ref('users/' + myUid + '/friends/' + fromUid).set(true).catch(() => {});
  await rtdb.ref('users/' + fromUid + '/friends/' + myUid).set(true).catch(() => {});
  await rtdb.ref('users/' + myUid + '/friendRequests/' + fromUid).remove().catch(() => {});
  showToast('Игрок добавлен в друзья!');
}

async function declineFriendRequest(fromUid) {
  if (!isUserLoggedIn() || !fromUid) return;
  await rtdb.ref('users/' + authState.user.uid + '/friendRequests/' + fromUid).remove().catch(() => {});
}

async function inviteFriendToRoom(friendUid) {
  if (!isUserLoggedIn() || !friendUid) return;
  if (!net.roomCode) {
    showToast('Сначала создайте онлайн-комнату!');
    return;
  }
  const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
  await rtdb.ref('users/' + friendUid + '/roomInvite').set({
    fromUid: authState.user.uid, fromName: myNick, code: net.roomCode, ts: Date.now()
  }).catch(() => {});
  showToast('Приглашение в комнату ' + net.roomCode + ' отправлено!');
}

function handleIncomingSocialAlerts(profile) {
  if (!profile || !authState.user) return;
  const myUid = authState.user.uid;

  if (profile.roomInvite && profile.roomInvite.code) {
    const inv = profile.roomInvite;
    rtdb.ref('users/' + myUid + '/roomInvite').remove().catch(() => {});
    if (Date.now() - (inv.ts || 0) < 120000) {
      if (confirm('Игрок ' + inv.fromName + ' приглашает вас в комнату ' + inv.code + '. Присоединиться?')) {
        if (typeof openModeSetup === 'function') openModeSetup('online');
        if (typeof joinOnlineRoom === 'function') joinOnlineRoom(inv.code);
      }
    }
  }

  if (profile.tradeOffer && profile.tradeOffer.fromUid) {
    const offer = profile.tradeOffer;
    openIncomingTradeModal(offer);
  }
}


async function renderFriendsSectionUI() {
  const sec = document.getElementById('profile-friends-section');
  if (!sec || !isUserLoggedIn()) return;

  const p = authState.profile;
  const reqs = Object.values(p.friendRequests || {});
  const friendUids = Object.keys(p.friends || {});

  let html = '<span class="field-label">ДРУЗЬЯ (' + friendUids.length + ')</span>';
  if (reqs.length > 0) {
    html += '<div class="friends-list" style="margin-bottom:6px;">';
    reqs.forEach(r => {
      html +=
        '<div class="friend-row" style="border-color:var(--accent-primary);">' +
          '<span class="friend-name">📩 Заявка: ' + r.name + '</span>' +
          '<div class="friend-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-acc-fr="' + r.uid + '">✓</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-dec-fr="' + r.uid + '">✕</button>' +
          '</div>' +
        '</div>';
    });
    html += '</div>';
  }

  if (friendUids.length === 0) {
    html += '<p class="dice-hint" style="text-align:left;">Нажмите на ник игрока во время онлайн-партии, чтобы добавить в друзья.</p>';
    sec.innerHTML = html;
  } else {
    html += '<div class="friends-list" id="friends-rows-wrap"></div>';
    sec.innerHTML = html;
    const wrap = sec.querySelector('#friends-rows-wrap');

    for (const fUid of friendUids) {
      let fData = authState.friendCache[fUid];
      try {
        const snap = await rtdb.ref('users/' + fUid).get();
        if (snap.exists()) {
          fData = snap.val();
          authState.friendCache[fUid] = fData;
        }
      } catch (e) {}

      const fName = (fData && fData.nickname) ? fData.nickname : 'Игрок';
      const isOnline = Boolean(fData && fData.online);
      const row = document.createElement('div');
      row.className = 'friend-row';
      row.innerHTML =
        '<div class="friend-info">' +
          '<span class="friend-status-dot' + (isOnline ? ' online' : '') + '"></span>' +
          '<span class="friend-name"></span>' +
        '</div>' +
        '<div class="friend-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" title="Пригласить в комнату" data-inv-fr="' + fUid + '">🎮</button>' +
          '<button type="button" class="btn btn-primary btn-sm" title="Обмен предметами" data-trd-fr="' + fUid + '">🔄 ТРЕЙД</button>' +
        '</div>';
      row.querySelector('.friend-name').textContent = fName;
      row.querySelector('[data-inv-fr]')?.addEventListener('click', () => inviteFriendToRoom(fUid));
      row.querySelector('[data-trd-fr]')?.addEventListener('click', () => openSendTradeModal(fUid, fData));
      wrap?.appendChild(row);
    }
  }

  sec.querySelectorAll('[data-acc-fr]').forEach(b => b.addEventListener('click', () => acceptFriendRequest(b.dataset.accFr)));
  sec.querySelectorAll('[data-dec-fr]').forEach(b => b.addEventListener('click', () => declineFriendRequest(b.dataset.decFr)));
}


function openSendTradeModal(friendUid, friendData) {
  const modal = document.getElementById('modal-trade');
  const body = document.getElementById('trade-modal-body');
  if (!modal || !body || !isUserLoggedIn()) return;

  const myOwned = Array.isArray(authState.profile.ownedItems) ? authState.profile.ownedItems : [];
  if (myOwned.length === 0) {
    showToast('У вас пока нет предметов в инвентаре для обмена');
    return;
  }

  let selectedKey = myOwned[0];
  const fName = (friendData && friendData.nickname) ? friendData.nickname : 'Друг';

  body.innerHTML =
    '<p class="dice-hint" style="text-align:left;">Выберите предмет из вашего инвентаря, который хотите подарить/обменять с <strong>' + fName + '</strong>:</p>' +
    '<div class="trade-items-grid" id="trade-my-grid"></div>' +
    '<button type="button" id="btn-confirm-send-trade" class="btn btn-primary btn-lg w-full">ОТПРАВИТЬ ПРЕДЛОЖЕНИЕ</button>';

  const grid = body.querySelector('#trade-my-grid');
  myOwned.forEach(invKey => {
    const parsed = parseInventoryKey(invKey);
    const meta = getCosmeticById(parsed.baseId);
    if (!meta) return;
    const specVar = parsed.isSpecial ? getProfileSpecialVariant(authState.profile, parsed.baseId) : null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-item-btn';
    if (invKey === selectedKey) btn.style.borderColor = '#22C55E';
    btn.innerHTML = '<div class="pi-icon">' + getItemVisualHtml(meta, specVar) + '</div><span class="pi-name">' + getFullItemTitle(meta) + '</span>';
    btn.addEventListener('click', () => {
      selectedKey = invKey;
      grid.querySelectorAll('.picker-item-btn').forEach(el => el.style.borderColor = 'var(--border-color)');
      btn.style.borderColor = '#22C55E';
    });
    grid.appendChild(btn);
  });
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);

  body.querySelector('#btn-confirm-send-trade')?.addEventListener('click', async () => {
    const parsed = parseInventoryKey(selectedKey);
    const specVar = parsed.isSpecial ? (getProfileSpecialVariant(authState.profile, parsed.baseId) || 'gold') : '';
    const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';

    await rtdb.ref('users/' + friendUid + '/tradeOffer').set({
      fromUid: authState.user.uid,
      fromName: myNick,
      itemKey: selectedKey,
      specVariant: specVar,
      ts: Date.now()
    }).catch(() => {});

    modal.classList.remove('active');
    showToast('Предложение обмена отправлено игроку ' + fName + '!');
  });

  modal.classList.add('active');
}

async function openIncomingTradeModal(offer) {
  const modal = document.getElementById('modal-trade');
  const body = document.getElementById('trade-modal-body');
  if (!modal || !body || !isUserLoggedIn()) return;

  const myUid = authState.user.uid;
  const parsed = parseInventoryKey(offer.itemKey);
  const meta = getCosmeticById(parsed.baseId);
  const itemTitle = meta ? getFullItemTitle(meta) : offer.itemKey;
  const preview = meta ? getItemVisualHtml(meta, offer.specVariant || null) : '🎁';

  body.innerHTML =
    '<div class="text-center" style="padding:10px;">' +
      '<div style="font-size:38px;margin-bottom:8px;">' + preview + '</div>' +
      '<p>Игрок <strong>' + offer.fromName + '</strong> передаёт вам предмет:</p>' +
      '<h3 style="font-family:\'Days One\',sans-serif;margin:8px 0;">' + itemTitle + '</h3>' +
      '<div class="online-choice-grid" style="margin-top:14px;">' +
        '<button type="button" id="btn-accept-trade" class="btn btn-primary">ПРИНЯТЬ</button>' +
        '<button type="button" id="btn-decline-trade" class="btn btn-secondary">ОТКЛОНИТЬ</button>' +
      '</div>' +
    '</div>';
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(body);

  body.querySelector('#btn-accept-trade')?.addEventListener('click', async () => {
    const senderSnap = await rtdb.ref('users/' + offer.fromUid).get();
    if (senderSnap.exists()) {
      const sData = senderSnap.val();
      const sOwned = Array.isArray(sData.ownedItems) ? sData.ownedItems : [];
      const idx = sOwned.indexOf(offer.itemKey);
      if (idx !== -1) {
        sOwned.splice(idx, 1);
        await rtdb.ref('users/' + offer.fromUid + '/ownedItems').set(sOwned).catch(() => {});
        const myOwned = Array.isArray(authState.profile.ownedItems) ? authState.profile.ownedItems : [];
        if (!myOwned.includes(offer.itemKey)) {
          const updates = { ownedItems: [...myOwned, offer.itemKey] };
          if (parsed.isSpecial && offer.specVariant) {
            updates['specialVariants/' + parsed.baseId] = offer.specVariant;
          }
          await rtdb.ref('users/' + myUid).update(updates).catch(() => {});
        }
        showToast('Предмет получен: ' + itemTitle);
      } else {
        showToast('Предмет уже недоступен у отправителя');
      }
    }
    await rtdb.ref('users/' + myUid + '/tradeOffer').remove().catch(() => {});
    modal.classList.remove('active');
  });

  body.querySelector('#btn-decline-trade')?.addEventListener('click', async () => {
    await rtdb.ref('users/' + myUid + '/tradeOffer').remove().catch(() => {});
    modal.classList.remove('active');
  });

  modal.classList.add('active');
}


async function openPlayerProfileModal(playerObj) {
  const modal = document.getElementById('modal-player-profile');
  const body = document.getElementById('player-profile-modal-body');
  if (!modal || !body || !playerObj) return;

  modal.classList.add('active');
  const peerId = playerObj.peerId || '';
  const isGuest = !peerId || peerId.startsWith('guest_');

  let profileData = playerObj.stats ? Object.assign({ nickname: playerObj.name }, playerObj.stats) : null;
  if (!isGuest && isUserLoggedIn()) {
    try {
      const snap = await rtdb.ref('users/' + peerId).get();
      if (snap.exists()) profileData = snap.val();
    } catch (e) {}
  }

  const eq = (profileData && profileData.equipped) ? profileData.equipped : (playerObj.equipped || {});
  const vars = (profileData && profileData.specialVariants) ? profileData.specialVariants : {};
  const dParts = (eq.diceSkin || 'classic').split('__');
  const diceSkin = dParts[0];
  const diceSpec = dParts[1] === 'special' ? (vars[diceSkin] || eq.diceVariant || 'gold') : '';

  const fParts = (eq.nickEffect || eq.nickBg || 'default').split('__');
  const nickEffect = fParts[0];
  const fxSpec = fParts[1] === 'special' ? (vars[nickEffect] || eq.fxVariant || 'gold') : '';

  const eParts = (eq.nickEmoji || '').split('__');
  const emBaseId = eParts[0];
  const emSpec = eParts[1] === 'special' ? (vars[emBaseId] || eq.emVariant || 'gold') : '';

  const displayNick = (profileData && profileData.nickname) ? profileData.nickname : (playerObj.name || 'Игрок');
  const prog = calcLevelProgress(profileData ? (profileData.xp || 0) : 0);

  const dieHtml = typeof buildMiniDieHtml === 'function' ? buildMiniDieHtml(diceSkin, diceSpec, 48, 5) : '🎲';
  const fxLayer = (nickEffect && nickEffect !== 'default' && typeof buildNickEffectLayerHtml === 'function')
    ? buildNickEffectLayerHtml(nickEffect, fxSpec, 7) : '';
  const emHtml = (emBaseId && typeof getStatusIconHtml === 'function')
    ? '<span class="nick-status-emoji' + (emSpec ? (' special-em-' + emSpec) : '') + '" style="position:relative;z-index:2;"> ' + getStatusIconHtml(emBaseId) + '</span>' : '';

  let friendBtnHtml = '';
  if (!isGuest && isUserLoggedIn() && peerId !== authState.user.uid) {
    const alreadyFriend = Boolean(authState.profile.friends && authState.profile.friends[peerId]);
    friendBtnHtml = alreadyFriend
      ? '<span class="badge" style="align-self:center;">✓ ВЫ ДРУЗЬЯ</span>'
      : '<button type="button" id="btn-modal-add-friend" class="btn btn-primary btn-sm w-full">➕ ДОБАВИТЬ В ДРУЗЬЯ</button>';
  }

  const statsHtml = !isGuest && profileData
    ? '<div class="mc-xp-section">' +
        '<div class="mc-xp-header"><span class="mc-lvl-num">УРОВЕНЬ ' + prog.level + '</span><span class="mc-xp-text">' + prog.currentXp + ' / ' + prog.neededXp + ' XP</span></div>' +
        '<div class="mc-xp-bar"><div class="mc-xp-fill" style="width:' + prog.pct + '%"></div><div class="mc-xp-segments"></div></div>' +
      '</div>' +
      '<div class="profile-stats-grid">' +
        '<div class="stat-box"><div class="stat-val">' + (profileData.gamesPlayed || 0) + '</div><div class="stat-lbl">Партий</div></div>' +
        '<div class="stat-box"><div class="stat-val">' + (profileData.wins || 0) + '</div><div class="stat-lbl">Побед</div></div>' +
        '<div class="stat-box"><div class="stat-val">' + (profileData.yahtzees || 0) + '</div><div class="stat-lbl">Яхт</div></div>' +
        '<div class="stat-box"><div class="stat-val">' + (profileData.highScore || 0) + '</div><div class="stat-lbl">Рекорд</div></div>' +
      '</div>' + friendBtnHtml
    : '<p class="dice-hint text-center" style="padding:10px;">Гостевой профиль (статистика не сохраняется)</p>';

  body.innerHTML =
    '<div class="profile-top-row">' +
      '<div class="profile-dice-preview" style="cursor:default;">' + dieHtml + '</div>' +
      '' +
        '<div class="profile-nick-badge nick-fx-' + nickEffect + (fxSpec ? (' special-' + fxSpec) : '') + '" style="max-width:100%;">' +
          fxLayer + '<strong class="profile-nick-val" style="position:relative;z-index:2;"></strong>' + emHtml +
        '</div>' +
      '</div>' +
    '</div>' + statsHtml;

  const nickStrong = body.querySelector('.profile-nick-val');
  if (nickStrong) nickStrong.textContent = displayNick;
  body.querySelector('#btn-modal-add-friend')?.addEventListener('click', (e) => {
    e.currentTarget.disabled = true;
    e.currentTarget.textContent = 'ЗАЯВКА ОТПРАВЛЕНА';
    sendFriendRequest(peerId);
  });
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(body);
}

