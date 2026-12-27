const PERMANENT_QUESTS = [
  { id: 'q_perm_yahtzee', type: 'combo_yahtzee', title: 'Выбить Яхту (5 одинаковых)', target: 1, money: 250, xp: 100, bp: 100 },
  { id: 'q_perm_win3', type: 'win_online', title: 'Выиграть 3 игры в онлайне', target: 3, money: 250, xp: 100, bp: 100 }
];

const ROTATING_QUEST_POOL = [
  { id: 'q_play10', type: 'play_online', title: 'Сыграть 10 игр (Онлайн)', target: 10, money: 250, xp: 100, bp: 100 },
  { id: 'q_upper63', type: 'upper_63', title: 'Закрыть 63/63 верхней секции', target: 1, money: 250, xp: 100, bp: 100 },
  { id: 'q_pts2000', type: 'total_points', title: 'Набрать 2 000 очков (за день)', target: 2000, money: 250, xp: 100, bp: 100 },
  { id: 'q_score225', type: 'score_225', title: 'Набрать 225 очков в одной игре', target: 1, money: 250, xp: 100, bp: 100 },
  { id: 'q_reaction', type: 'use_reaction', title: 'Использовать реакцию в игре', target: 1, money: 250, xp: 100, bp: 100 },
  { id: 'q_fullhouse', type: 'combo_fullHouse', title: 'Выбить Фулл-хаус', target: 1, money: 250, xp: 100, bp: 100 },
  { id: 'q_lstraight', type: 'combo_largeStraight', title: 'Выбить Большой стрит', target: 1, money: 250, xp: 100, bp: 100 },
  { id: 'q_chance25', type: 'chance_25', title: 'Выбить 25+ очков в ячейке Шанс', target: 1, money: 250, xp: 100, bp: 100 }
];

let questCountdownTimer = null;

function getTodayUtcKey() {
  return new Date().toISOString().slice(0, 10);
}

function getMsToNextUtcMidnight() {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  return Math.max(0, next - now.getTime());
}

function formatQuestCountdown(ms) {
  const sec = Math.floor(ms / 1000);
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return h + ':' + m + ':' + s;
}

async function checkAndRefreshDailyQuests() {
  if (!isUserLoggedIn()) return;
  const today = getTodayUtcKey();
  const dq = authState.profile.dailyQuests;
  if (dq && dq.date === today && Array.isArray(dq.items) && dq.items.length === 5) return;

  const prevRotatingIds = (dq && Array.isArray(dq.rotatingIds)) ? dq.rotatingIds : [];
  let candidates = ROTATING_QUEST_POOL.filter(q => !prevRotatingIds.includes(q.id));
  if (candidates.length < 3) candidates = [...ROTATING_QUEST_POOL];

  const pickedRotating = [...candidates].sort(() => Math.random() - 0.5).slice(0, 3);
  const combined = [...PERMANENT_QUESTS, ...pickedRotating].map(q => ({
    id: q.id,
    type: q.type,
    title: q.title,
    target: q.target,
    money: q.money,
    xp: q.xp,
    bp: q.bp,
    progress: 0,
    claimed: false
  }));

  await rtdb.ref('users/' + authState.user.uid + '/dailyQuests').set({
    date: today,
    rotatingIds: pickedRotating.map(q => q.id),
    items: combined
  }).catch(() => {});
}

async function trackDailyQuestEvent(eventType, amount = 1) {
  if (state.mode !== 'online') return;
  if (!isUserLoggedIn() || !authState.profile.dailyQuests) return;
  const dq = authState.profile.dailyQuests;
  if (dq.date !== getTodayUtcKey() || !Array.isArray(dq.items)) return;

  let changed = false;
  const nextItems = dq.items.map(q => {
    if (q.type === eventType && !q.claimed && q.progress < q.target) {
      changed = true;
      return Object.assign({}, q, { progress: Math.min(q.target, (q.progress || 0) + amount) });
    }
    return q;
  });

  if (changed) {
    authState.profile.dailyQuests.items = nextItems;
    renderInGameQuestsPC();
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
    'battlepass/xp': curBpXp + q.bp,
    'dailyQuests/items': items
  }).catch(() => {});

  if (typeof sound !== 'undefined' && sound.combo) sound.combo();
  showToast('Награда получена: +' + q.money + ' $, +' + q.xp + ' XP, +' + q.bp + ' BP');
}

function buildDailyQuestsSectionHtml() {
  if (!isUserLoggedIn() || !authState.profile.dailyQuests) return '';
  const items = authState.profile.dailyQuests.items || [];
  let cardsHtml = '';

  items.forEach((q, idx) => {
    const done = q.progress >= q.target;
    const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
    const act = q.claimed
      ? '<span class="badge">✓ ПОЛУЧЕНО</span>'
      : (done
          ? '<button type="button" class="btn btn-primary btn-sm" data-claim-quest="' + idx + '">ЗАБРАТЬ</button>'
          : '<span class="quest-prog-txt">' + q.progress + ' / ' + q.target + '</span>');

    cardsHtml +=
      '<div class="quest-card' + (q.claimed ? ' is-claimed' : (done ? ' is-ready' : '')) + '">' +
        '<div class="quest-top">' +
          '<span class="quest-name">' + q.title + '</span>' +
          '<span class="quest-rewards">+' + q.money + '$ • +' + q.xp + 'XP • +' + q.bp + 'BP</span>' +
        '</div>' +
        '<div class="quest-bar-wrap"><div class="quest-bar-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="quest-footer">' +
          '<span class="quest-prog-txt">Прогресс: ' + q.progress + '/' + q.target + '</span>' +
          act +
        '</div>' +
      '</div>';
  });

  return (
    '<div class="bp-quests-wrap">' +
      '<div class="quests-header">' +
        '<h3 class="quests-title">📋 ЕЖЕДНЕВНЫЕ ЗАДАНИЯ (ОНЛАЙН)</h3>' +
        '<span class="quests-timer-pill">Обновление через: <strong class="quests-cd-lbl">' + formatQuestCountdown(getMsToNextUtcMidnight()) + '</strong></span>' +
      '</div>' +
      '<div class="quests-grid">' + cardsHtml + '</div>' +
    '</div>'
  );
}

function renderDailyQuestsUI() {
  renderInGameQuestsPC();
  if (!questCountdownTimer) {
    questCountdownTimer = setInterval(() => {
      const str = formatQuestCountdown(getMsToNextUtcMidnight());
      document.querySelectorAll('.quests-cd-lbl').forEach(el => { el.textContent = str; });
    }, 1000);
  }
}

function renderInGameQuestsPC() {
  const box = document.getElementById('pc-ingame-quests');
  if (!box) return;

  if (window.innerWidth <= 820 || state.mode !== 'online' || !isUserLoggedIn() || !authState.profile.dailyQuests) {
    box.classList.add('hidden');
    return;
  }

  const items = authState.profile.dailyQuests.items || [];
  if (!items.length) {
    box.classList.add('hidden');
    return;
  }

  box.classList.remove('hidden');
  let listHtml = '';
  items.forEach(q => {
    const done = q.progress >= q.target;
    listHtml +=
      '<div class="pc-iq-item' + (done ? ' done' : '') + '" title="' + q.title + '">' +
        '<div class="pc-iq-title">' + (done ? '✓ ' : '') + q.title + '</div>' +
        '<div class="pc-iq-sub">' + q.progress + ' / ' + q.target + ' (+250$)</div>' +
      '</div>';
  });

  box.innerHTML =
    '<div class="pc-iq-header">' +
      '<span>📋 ЕЖЕДНЕВНЫЕ ЗАДАНИЯ (ОНЛАЙН)</span>' +
      '<span>Сброс через: <strong class="quests-cd-lbl">' + formatQuestCountdown(getMsToNextUtcMidnight()) + '</strong></span>' +
    '</div>' +
    '<div class="pc-iq-list">' + listHtml + '</div>';
}

