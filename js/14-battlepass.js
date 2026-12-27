const BP_ENABLED = false; // Переключить на true, когда распишем все 150 уровней
const BP_TOTAL_LEVELS = 150;
const BP_XP_PER_LEVEL = 100;
const BP_PREMIUM_PRICE = 5000;

function roundToHundreds(val) {
  return Math.round(val / 100) * 100;
}

function buildBattlepassCatalog() {
  const levels = [];
  for (let lvl = 1; lvl <= BP_TOTAL_LEVELS; lvl++) {
    const blockIdx = Math.floor((lvl - 1) / 15);
    const ratio = blockIdx / 9;

    let freeReward = { type: 'none', label: '—', icon: '·' };
    let premReward = { type: 'none', label: '—', icon: '·' };

    if (lvl % 15 === 0) {
      const luckTier = blockIdx >= 8 ? 'legendary' : (blockIdx >= 6 ? 'exceptional' : (blockIdx >= 3 ? 'elite' : 'rare'));
      const luckNames = { rare: 'Удача (Редк.)', elite: 'Удача (Элит.)', exceptional: 'Удача (Искл.)', legendary: 'Удача (Секр.)' };
      const premCount = Math.min(5, 3 + Math.floor(blockIdx / 4));
      freeReward = { type: 'luck', tier: luckTier, count: 1, label: luckNames[luckTier] + ' x1', icon: '🍀' };
      premReward = { type: 'luck', tier: luckTier, count: premCount, label: luckNames[luckTier] + ' x' + premCount, icon: '🌟' };
    } else if (lvl % 5 === 0) {
      const freeMoney = roundToHundreds(500 + (5000 - 500) * ratio);
      const premMoney = roundToHundreds(1000 + (5000 - 1000) * ratio);
      freeReward = { type: 'money', amount: freeMoney, label: freeMoney + ' $', icon: '💵' };
      premReward = { type: 'money', amount: premMoney, label: premMoney + ' $', icon: '💰' };
    }

    levels.push({ level: lvl, free: freeReward, prem: premReward });
  }
  return levels;
}

const BATTLEPASS_LEVELS = buildBattlepassCatalog();

async function buyPremiumBattlepass() {
  if (!BP_ENABLED || !isUserLoggedIn()) return;
  const p = authState.profile;
  if (p.battlepass && p.battlepass.owned) return;
  if ((p.money || 0) < BP_PREMIUM_PRICE) {
    showToast('Недостаточно валюты (нужно ' + BP_PREMIUM_PRICE + ' $)');
    return;
  }
  await rtdb.ref('users/' + authState.user.uid).update({
    money: (p.money || 0) - BP_PREMIUM_PRICE,
    'battlepass/owned': true
  }).catch(() => {});
  if (typeof sound !== 'undefined' && sound.yahtzee) sound.yahtzee();
  if (typeof launchConfetti === 'function') launchConfetti();
  showToast('👑 Бонусный Батлпасс активирован!');
}

async function claimBattlepassReward(levelNum, lane) {
  if (!BP_ENABLED || !isUserLoggedIn()) return;
  const p = authState.profile;
  const bp = p.battlepass || {};
  const unlockedLvl = Math.min(BP_TOTAL_LEVELS, Math.floor((bp.xp || 0) / BP_XP_PER_LEVEL) + 1);
  if (unlockedLvl < levelNum) return;
  if (lane === 'prem' && !bp.owned) return;

  const claimedKey = lane === 'prem' ? 'claimedPrem' : 'claimedFree';
  if (bp[claimedKey] && bp[claimedKey][levelNum]) return;

  const lvlObj = BATTLEPASS_LEVELS.find(x => x.level === levelNum);
  const reward = lvlObj ? lvlObj[lane] : null;
  if (!reward || reward.type === 'none') return;

  const updates = { ['battlepass/' + claimedKey + '/' + levelNum]: true };
  if (reward.type === 'money') {
    updates.money = (p.money || 0) + reward.amount;
  } else if (reward.type === 'luck') {
    const curCharges = (typeof getLuckCharges === 'function') ? getLuckCharges(p) : { rare: 0, elite: 0, exceptional: 0, legendary: 0 };
    updates['luckCharges/' + reward.tier] = (curCharges[reward.tier] || 0) + (reward.count || 1);
  } else if (reward.type === 'item') {
    const owned = Array.isArray(p.ownedItems) ? p.ownedItems : [];
    if (!owned.includes(reward.itemId)) updates.ownedItems = [...owned, reward.itemId];
  }

  await rtdb.ref('users/' + authState.user.uid).update(updates).catch(() => {});
  if (typeof sound !== 'undefined' && sound.combo) sound.combo();
  showToast('Получено: ' + reward.label);
}

function renderBattlepassUI() {
  const wrap = document.getElementById('battlepass-shop-wrap');
  if (!wrap) return;
  if (!isUserLoggedIn()) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  wrap.classList.toggle('is-grayed-out', !BP_ENABLED);

  const bp = authState.profile.battlepass || {};
  const bpXp = bp.xp || 0;
  const curLvl = Math.min(BP_TOTAL_LEVELS, Math.floor(bpXp / BP_XP_PER_LEVEL) + 1);
  const remXp = bpXp % BP_XP_PER_LEVEL;
  const pct = Math.min(100, Math.round((remXp / BP_XP_PER_LEVEL) * 100));

  const topActionHtml = !BP_ENABLED
    ? '<span class="bp-coming-banner">🔒 СКОРО • СЕЗОН В РАЗРАБОТКЕ</span>'
    : (bp.owned
        ? '<span class="badge" style="background:rgba(34,197,94,0.2);color:#4ADE80;">✓ БОНУСНЫЙ АКТИВЕН</span>'
        : '<button type="button" id="btn-buy-prem-bp" class="btn btn-primary btn-sm">БОНУСНЫЙ БП • ' + BP_PREMIUM_PRICE + ' $</button>');

  let trackHtml = '';
  BATTLEPASS_LEVELS.slice(0, 30).forEach(item => {
    const reached = curLvl >= item.level;
    const freeClaimed = Boolean(bp.claimedFree && bp.claimedFree[item.level]);
    const premClaimed = Boolean(bp.claimedPrem && bp.claimedPrem[item.level]);

    const freeBtn = item.free.type === 'none'
      ? ''
      : (freeClaimed ? '<span class="badge">✓</span>' : (reached ? '<button type="button" class="btn btn-primary btn-sm" data-bp-claim="free:' + item.level + '">ЗАБРАТЬ</button>' : ''));
    const premBtn = item.prem.type === 'none'
      ? ''
      : (premClaimed ? '<span class="badge">✓</span>' : (reached && bp.owned ? '<button type="button" class="btn btn-luck btn-sm" data-bp-claim="prem:' + item.level + '">ЗАБРАТЬ</button>' : ''));

    trackHtml +=
      '<div class="bp-col-card' + (reached ? ' is-reached' : '') + '">' +
        '<div class="bp-col-lvl">УР. ' + item.level + '</div>' +
        '<div class="bp-lane-box">' +
          '<span class="bp-lane-tag">НАЧАЛЬНЫЙ</span>' +
          '<div class="bp-lane-ico">' + item.free.icon + '</div>' +
          '<div class="bp-lane-lbl">' + item.free.label + '</div>' + freeBtn +
        '</div>' +
        '<div class="bp-lane-box premium">' +
          '<span class="bp-lane-tag">БОНУСНЫЙ</span>' +
          '<div class="bp-lane-ico">' + item.prem.icon + '</div>' +
          '<div class="bp-lane-lbl">' + item.prem.label + '</div>' + premBtn +
        '</div>' +
      '</div>';
  });

function renderBattlepassUI() {
  const wrap = document.getElementById('battlepass-shop-wrap');
  if (!wrap) return;
  if (!isUserLoggedIn()) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  wrap.classList.toggle('is-grayed-out', !BP_ENABLED);

  const bp = authState.profile.battlepass || {};
  const bpXp = bp.xp || 0;
  const curLvl = Math.min(BP_TOTAL_LEVELS, Math.floor(bpXp / BP_XP_PER_LEVEL) + 1);
  const remXp = bpXp % BP_XP_PER_LEVEL;
  const pct = Math.min(100, Math.round((remXp / BP_XP_PER_LEVEL) * 100));

  const topActionHtml = !BP_ENABLED
    ? '<span class="bp-coming-banner">🔒 СКОРО • СЕЗОН В РАЗРАБОТКЕ</span>'
    : (bp.owned
        ? '<span class="badge" style="background:rgba(34,197,94,0.2);color:#4ADE80;">✓ БОНУСНЫЙ АКТИВЕН</span>'
        : '<button type="button" id="btn-buy-prem-bp" class="btn btn-primary btn-sm">БОНУСНЫЙ БП • ' + BP_PREMIUM_PRICE + ' $</button>');

  let trackHtml = '';
  BATTLEPASS_LEVELS.slice(0, 30).forEach(item => {
    const reached = curLvl >= item.level;
    const freeClaimed = Boolean(bp.claimedFree && bp.claimedFree[item.level]);
    const premClaimed = Boolean(bp.claimedPrem && bp.claimedPrem[item.level]);

    const freeBtn = item.free.type === 'none'
      ? ''
      : (freeClaimed ? '<span class="badge">✓</span>' : (reached ? '<button type="button" class="btn btn-primary btn-sm" data-bp-claim="free:' + item.level + '">ЗАБРАТЬ</button>' : ''));
    const premBtn = item.prem.type === 'none'
      ? ''
      : (premClaimed ? '<span class="badge">✓</span>' : (reached && bp.owned ? '<button type="button" class="btn btn-luck btn-sm" data-bp-claim="prem:' + item.level + '">ЗАБРАТЬ</button>' : ''));

    trackHtml +=
      '<div class="bp-col-card' + (reached ? ' is-reached' : '') + '">' +
        '<div class="bp-col-lvl">УР. ' + item.level + '</div>' +
        '<div class="bp-lane-box">' +
          '<span class="bp-lane-tag">НАЧАЛЬНЫЙ</span>' +
          '<div class="bp-lane-ico">' + item.free.icon + '</div>' +
          '<div class="bp-lane-lbl">' + item.free.label + '</div>' + freeBtn +
        '</div>' +
        '<div class="bp-lane-box premium">' +
          '<span class="bp-lane-tag">БОНУСНЫЙ</span>' +
          '<div class="bp-lane-ico">' + item.prem.icon + '</div>' +
          '<div class="bp-lane-lbl">' + item.prem.label + '</div>' + premBtn +
        '</div>' +
      '</div>';
  });

