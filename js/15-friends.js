const socialState = {
  friendsData: {},
  friendRefs: {},
  inviteModalOpen: false,
  friendsModalOpen: false,
  activeFriendsTab: 'list',
  pendingInvite: null
};

function getPresenceMeta(presence) {
  if (presence === 'in_game') return { cls: 'in_game', label: 'В игре', rank: 1 };
  if (presence === 'online') return { cls: 'online', label: 'В сети', rank: 0 };
  return { cls: 'offline', label: 'Не в сети', rank: 2 };
}

function isCurrentlyInMatch() {
  return Boolean(document.getElementById('screen-game')?.classList.contains('active'));
}

function syncFriendsLiveListeners(friendUids) {
  const uidSet = new Set(friendUids);
  Object.keys(socialState.friendRefs).forEach(uid => {
    if (!uidSet.has(uid)) {
      socialState.friendRefs[uid].off();
      delete socialState.friendRefs[uid];
      delete socialState.friendsData[uid];
    }
  });

  friendUids.forEach(uid => {
    if (socialState.friendRefs[uid]) return;
    const ref = rtdb.ref('users/' + uid);
    socialState.friendRefs[uid] = ref;
    ref.on('value', (snap) => {
      if (snap.exists()) {
        socialState.friendsData[uid] = snap.val();
        renderFriendsListRows();
        if (socialState.inviteModalOpen) renderInviteFriendsList();
      }
    });
  });
}

async function sendFriendRequestByUid(targetUid, targetNameHint = '') {
  if (!isUserLoggedIn() || !targetUid || targetUid === authState.user.uid) return;
  if (authState.profile.friends && authState.profile.friends[targetUid]) {
    showToast('Этот игрок уже у вас в друзьях');
    return;
  }
  if (authState.profile.sentRequests && authState.profile.sentRequests[targetUid]) {
    showToast('Заявка этому игроку уже отправлена');
    return;
  }

  let targetName = targetNameHint;
  if (!targetName) {
    try {
      const tSnap = await rtdb.ref('users/' + targetUid + '/nickname').get();
      if (tSnap.exists()) targetName = tSnap.val();
    } catch (e) {}
  }

  const myUid = authState.user.uid;
  const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
  const now = Date.now();

  await rtdb.ref('users/' + targetUid + '/friendRequests/' + myUid).set({
    uid: myUid, name: myNick, ts: now
  }).catch(() => {});

  await rtdb.ref('users/' + myUid + '/sentRequests/' + targetUid).set({
    uid: targetUid, name: targetName || 'Игрок', ts: now
  }).catch(() => {});

  showToast('Заявка в друзья отправлена!');
}

async function sendFriendRequestByCode(rawCode) {
  if (!isUserLoggedIn()) return;
  const code = String(rawCode || '').trim().toUpperCase();
  if (code.length !== 6) {
    showToast('Введите 6-значный ID игрока');
    return;
  }
  if (code === authState.profile.friendCode) {
    showToast('Нельзя добавить самого себя');
    return;
  }

  let targetUid = '';
  let targetName = '';
  try {
    const snap = await rtdb.ref('friendCodes/' + code).get();
    if (snap.exists()) targetUid = snap.val();
  } catch (e) {}

  if (!targetUid) {
    try {
      const usersSnap = await rtdb.ref('users').orderByChild('friendCode').equalTo(code).get();
      if (usersSnap.exists()) {
        usersSnap.forEach(ch => {
          targetUid = ch.key;
          const v = ch.val();
          if (v && v.nickname) targetName = v.nickname;
        });
      }
    } catch (e) {}
  }

  if (!targetUid) {
    showToast('Игрок с ID ' + code + ' не найден');
    return;
  }
  await sendFriendRequestByUid(targetUid, targetName);
}

async function acceptFriendRequest(fromUid) {
  if (!isUserLoggedIn() || !fromUid) return;
  const myUid = authState.user.uid;
  await rtdb.ref('users/' + myUid + '/friends/' + fromUid).set(true).catch(() => {});
  await rtdb.ref('users/' + fromUid + '/friends/' + myUid).set(true).catch(() => {});
  await rtdb.ref('users/' + myUid + '/friendRequests/' + fromUid).remove().catch(() => {});
  await rtdb.ref('users/' + fromUid + '/sentRequests/' + myUid).remove().catch(() => {});
  showToast('Игрок добавлен в друзья!');
}

async function declineFriendRequest(fromUid) {
  if (!isUserLoggedIn() || !fromUid) return;
  const myUid = authState.user.uid;
  await rtdb.ref('users/' + myUid + '/friendRequests/' + fromUid).remove().catch(() => {});
  await rtdb.ref('users/' + fromUid + '/sentRequests/' + myUid).remove().catch(() => {});
}

async function cancelSentFriendRequest(targetUid) {
  if (!isUserLoggedIn() || !targetUid) return;
  const myUid = authState.user.uid;
  await rtdb.ref('users/' + myUid + '/sentRequests/' + targetUid).remove().catch(() => {});
  await rtdb.ref('users/' + targetUid + '/friendRequests/' + myUid).remove().catch(() => {});
  showToast('Заявка отменена');
}

async function removeFriendByUid(friendUid) {
  if (!isUserLoggedIn() || !friendUid) return;
  if (!confirm('Удалить игрока из друзей?')) return;
  const myUid = authState.user.uid;
  await rtdb.ref('users/' + myUid + '/friends/' + friendUid).remove().catch(() => {});
  await rtdb.ref('users/' + friendUid + '/friends/' + myUid).remove().catch(() => {});
  showToast('Игрок удалён из друзей');
}

function updateFriendsNavButtons() {
  const logged = isUserLoggedIn();
  const reqCount = logged && authState.profile.friendRequests
    ? Object.keys(authState.profile.friendRequests).length : 0;

  Array.of('btn-pc-friends', 'btn-mob-game-friends', 'btn-mob-hub-friends').forEach(id => {
    document.getElementById(id)?.classList.toggle('hidden', !logged);
  });

  Array.of('pc-friends-badge', 'mob-game-friends-badge', 'mob-hub-friends-badge', 'prof-friends-badge').forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(reqCount);
    el.classList.toggle('hidden', reqCount === 0);
  });

  if (typeof refreshProfileCombinedBadge === 'function') {
    refreshProfileCombinedBadge();
  }
}

function switchFriendsModalTab(tabName) {
  const isReq = tabName === 'requests';
  socialState.activeFriendsTab = isReq ? 'requests' : 'list';

  const pill = document.getElementById('friends-slider-pill');
  if (pill) pill.style.transform = isReq ? 'translateX(100%)' : 'translateX(0%)';

  document.querySelectorAll('[data-friends-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.friendsTab === socialState.activeFriendsTab);
  });
  document.getElementById('friends-tab-list')?.classList.toggle('active', !isReq);
  document.getElementById('friends-tab-requests')?.classList.toggle('active', isReq);
}

function openFriendsModal(defaultTab = 'list') {
  if (!isUserLoggedIn()) {
    showToast('Войдите через Google, чтобы открыть друзей');
    return;
  }
  const modal = document.getElementById('modal-friends');
  if (!modal) return;
  socialState.friendsModalOpen = true;
  renderFriendsSectionUI();
  switchFriendsModalTab(defaultTab);
  modal.classList.add('active');
}

function renderFriendsSectionUI() {
  updateFriendsNavButtons();
  if (!isUserLoggedIn()) return;

  const p = authState.profile;
  const friendUids = Object.keys(p.friends || {});
  const incomingReqs = Object.values(p.friendRequests || {});
  const sentReqs = Object.values(p.sentRequests || {});

  syncFriendsLiveListeners(friendUids);

  const listCntEl = document.getElementById('friends-tab-count');
  const reqCntEl = document.getElementById('requests-tab-count');
  if (listCntEl) listCntEl.textContent = String(friendUids.length);
  if (reqCntEl) reqCntEl.textContent = String(incomingReqs.length);

  renderFriendsListRows();
  renderFriendsRequestsBox(incomingReqs, sentReqs);
}

function renderFriendsRequestsBox(incomingReqs, sentReqs) {
  const box = document.getElementById('friends-requests-box');
  if (!box) return;
  box.innerHTML = '';

  const incWrap = document.createElement('div');
  const incTitle = document.createElement('div');
  incTitle.className = 'req-group-title';
  incTitle.textContent = 'ВХОДЯЩИЕ ЗАПРОСЫ (' + incomingReqs.length + ')';
  incWrap.appendChild(incTitle);

  if (incomingReqs.length === 0) {
    const p = document.createElement('p');
    p.className = 'dice-hint';
    p.style.cssText = 'text-align:left;margin-bottom:10px;';
    p.textContent = 'Нет входящих запросов в друзья';
    incWrap.appendChild(p);
  } else {
    const list = document.createElement('div');
    list.className = 'friends-list';
    list.style.marginBottom = '12px';
    incomingReqs.forEach(r => {
      const row = document.createElement('div');
      row.className = 'friend-row';
      row.style.borderColor = 'var(--accent-primary)';
      const nm = document.createElement('span');
      nm.className = 'friend-name';
      nm.textContent = r.name || 'Игрок';
      const acts = document.createElement('div');
      acts.className = 'friend-actions';
      const btnAcc = document.createElement('button');
      btnAcc.type = 'button';
      btnAcc.className = 'btn btn-primary btn-sm';
      btnAcc.textContent = '✓ ПРИНЯТЬ';
      btnAcc.addEventListener('click', () => acceptFriendRequest(r.uid));
      const btnDec = document.createElement('button');
      btnDec.type = 'button';
      btnDec.className = 'btn btn-secondary btn-sm';
      btnDec.textContent = '✕';
      btnDec.addEventListener('click', () => declineFriendRequest(r.uid));
      acts.append(btnAcc, btnDec);
      row.append(nm, acts);
      list.appendChild(row);
    });
    incWrap.appendChild(list);
  }

  const sentWrap = document.createElement('div');
  const sentTitle = document.createElement('div');
  sentTitle.className = 'req-group-title';
  sentTitle.textContent = 'ОТПРАВЛЕННЫЕ ЗАПРОСЫ (' + sentReqs.length + ')';
  sentWrap.appendChild(sentTitle);

  if (sentReqs.length === 0) {
    const p = document.createElement('p');
    p.className = 'dice-hint';
    p.style.textAlign = 'left';
    p.textContent = 'Нет исходящих запросов';
    sentWrap.appendChild(p);
  } else {
    const list = document.createElement('div');
    list.className = 'friends-list';
    sentReqs.forEach(s => {
      const row = document.createElement('div');
      row.className = 'friend-row';
      const nm = document.createElement('span');
      nm.className = 'friend-name';
      nm.textContent = s.name || 'Игрок';
      const btnCan = document.createElement('button');
      btnCan.type = 'button';
      btnCan.className = 'btn btn-secondary btn-sm';
      btnCan.textContent = 'ОТМЕНИТЬ';
      btnCan.addEventListener('click', () => cancelSentFriendRequest(s.uid));
      row.append(nm, btnCan);
      list.appendChild(row);
    });
    sentWrap.appendChild(list);
  }

  box.append(incWrap, sentWrap);
}

function getSortedFriendsEntries() {
  if (!isUserLoggedIn() || !authState.profile.friends) return Array.of();
  const uids = Object.keys(authState.profile.friends);
  return uids.map(uid => {
    const data = socialState.friendsData[uid] || { uid, nickname: 'Игрок', presence: 'offline' };
    const meta = getPresenceMeta(data.presence);
    return { uid, data, meta };
  }).sort((a, b) => a.meta.rank - b.meta.rank);
}

function getJoinableFriendRoomCode(friendData) {
  if (!friendData || !friendData.activeRoom || !friendData.activeRoom.code) return '';
  if (friendData.presence === 'offline') return '';
  const ar = friendData.activeRoom;
  if (ar.updatedAt && (Date.now() - Number(ar.updatedAt)) > 30 * 60 * 1000) return '';
  const code = String(ar.code);
  if (!/^\d{4}$/.test(code) || code === net.roomCode) return '';
  const myUid = isUserLoggedIn() ? authState.user.uid : '';
  const members = Array.isArray(ar.memberIds) ? ar.memberIds : Array.of();
  if (ar.status === 'lobby') {
    if (members.length >= 8 && !members.includes(myUid)) return '';
    return code;
  }
  if (ar.status === 'playing' && myUid && members.includes(myUid)) return code;
  return '';
}

function renderFriendsListRows() {
  const list = document.getElementById('friends-live-list');
  if (!list) return;
  const entries = getSortedFriendsEntries();
  if (entries.length === 0) {
    list.textContent = '';
    const p = document.createElement('p');
    p.className = 'dice-hint';
    p.style.textAlign = 'left';
    p.textContent = 'Список друзей пуст. Введите 6-значный ID друга выше.';
    list.appendChild(p);
    return;
  }
  const inMatch = isCurrentlyInMatch();
  list.textContent = '';

  entries.forEach(({ uid, data, meta }) => {
    const row = document.createElement('div');
    row.className = 'friend-row';
    const name = data.nickname || 'Игрок';
    const joinCode = !inMatch ? getJoinableFriendRoomCode(data) : '';

    const info = document.createElement('div');
    info.className = 'friend-info';
    const dot = document.createElement('span');
    dot.className = 'friend-status-dot ' + meta.cls;
    const col = document.createElement('div');
    col.className = 'friend-name-col';
    const nm = document.createElement('span');
    nm.className = 'friend-name';
    nm.textContent = name;
    const st = document.createElement('span');
    st.className = 'friend-state-txt';
    st.textContent = meta.label;
    col.append(nm, st);
    info.append(dot, col);

    const acts = document.createElement('div');
    acts.className = 'friend-actions';
    if (joinCode) {
      const bJoin = document.createElement('button');
      bJoin.type = 'button';
      bJoin.className = 'btn btn-primary btn-sm';
      bJoin.textContent = '🎮 ПОДКЛЮЧИТЬСЯ';
      bJoin.addEventListener('click', () => {
        socialState.friendsModalOpen = false;
        document.getElementById('modal-friends')?.classList.remove('active');
        if (typeof openModeSetup === 'function') openModeSetup('online');
        if (typeof joinOnlineRoom === 'function') joinOnlineRoom(joinCode);
      });
      acts.appendChild(bJoin);
    }

    if (!inMatch) {
      if (net.roomCode && data.presence === 'online') {
        const bInv = document.createElement('button');
        bInv.type = 'button';
        bInv.className = 'btn btn-secondary btn-sm';
        bInv.textContent = '📩';
        bInv.addEventListener('click', async () => {
          bInv.disabled = true;
          const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
          await rtdb.ref('users/' + uid + '/roomInvite').set({
            fromUid: authState.user.uid, fromName: myNick, code: net.roomCode, ts: Date.now()
          }).catch(() => {});
          showToast('Приглашение отправлено!');
        });
        acts.appendChild(bInv);
      }
      const bTr = document.createElement('button');
      bTr.type = 'button';
      bTr.className = 'btn btn-secondary btn-sm';
      bTr.textContent = '🔄 ТРЕЙД';
      bTr.addEventListener('click', () => {
        socialState.friendsModalOpen = false;
        document.getElementById('modal-friends')?.classList.remove('active');
        if (typeof openTradeComposer === 'function') openTradeComposer(uid, data, null);
      });
      acts.appendChild(bTr);
    }

    const bDel = document.createElement('button');
    bDel.type = 'button';
    bDel.className = 'btn btn-secondary btn-sm';
    bDel.textContent = '🗑️';
    bDel.addEventListener('click', () => removeFriendByUid(uid));
    acts.appendChild(bDel);

    row.append(info, acts);
    list.appendChild(row);
  });
}

function openInviteFriendsModal() {
  if (!isUserLoggedIn() || !net.roomCode) return;
  const modal = document.getElementById('modal-invite-friends');
  if (!modal) return;
  socialState.inviteModalOpen = true;
  renderInviteFriendsList();
  modal.classList.add('active');
}

function renderInviteFriendsList() {
  const list = document.getElementById('invite-friends-list');
  if (!list) return;
  const entries = getSortedFriendsEntries();
  list.textContent = '';
  if (entries.length === 0) {
    const p = document.createElement('p');
    p.className = 'dice-hint text-center';
    p.textContent = 'У вас пока нет добавленных друзей.';
    list.appendChild(p);
    return;
  }
  entries.forEach(({ uid, data, meta }) => {
    const canInvite = data.presence === 'online';
    const row = document.createElement('div');
    row.className = 'friend-row';
    const info = document.createElement('div');
    info.className = 'friend-info';
    const dot = document.createElement('span');
    dot.className = 'friend-status-dot ' + meta.cls;
    const col = document.createElement('div');
    col.className = 'friend-name-col';
    const nm = document.createElement('span');
    nm.className = 'friend-name';
    nm.textContent = data.nickname || 'Игрок';
    const st = document.createElement('span');
    st.className = 'friend-state-txt';
    st.textContent = meta.label;
    col.append(nm, st);
    info.append(dot, col);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary btn-sm';
    btn.disabled = !canInvite;
    btn.textContent = data.presence === 'in_game' ? 'В ИГРЕ' : (canInvite ? 'ПРИГЛАСИТЬ' : 'ОФЛАЙН');
    if (canInvite) {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'ОТПРАВЛЕНО';
        const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
        await rtdb.ref('users/' + uid + '/roomInvite').set({
          fromUid: authState.user.uid, fromName: myNick, code: net.roomCode, ts: Date.now()
        }).catch(() => {});
        showToast('Приглашение отправлено!');
      });
    }
    row.append(info, btn);
    list.appendChild(row);
  });
}

function handleIncomingSocialAlerts(profile) {
  if (!profile || !authState.user) return;
  const myUid = authState.user.uid;
  if (profile.roomInvite && profile.roomInvite.code) {
    const inv = profile.roomInvite;
    rtdb.ref('users/' + myUid + '/roomInvite').remove().catch(() => {});
    if (Date.now() - (inv.ts || 0) < 120000 && !isCurrentlyInMatch()) {
      socialState.pendingInvite = inv;
      const txt = document.getElementById('room-invite-text');
      if (txt) txt.textContent = 'Игрок ' + inv.fromName + ' приглашает вас в комнату ' + inv.code;
      document.getElementById('modal-room-invite')?.classList.add('active');
    }
  }
  if (profile.tradeOffer && profile.tradeOffer.fromUid) {
    const legacy = profile.tradeOffer;
    const tid = legacy.fromUid + '_' + (legacy.ts || Date.now());
    rtdb.ref('users/' + myUid + '/tradeOffers/' + tid).set(Object.assign({ id: tid }, legacy)).catch(() => {});
    rtdb.ref('users/' + myUid + '/tradeOffer').remove().catch(() => {});
  }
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
  const diceSkin = dParts.at(0);
  const diceSpec = dParts.at(1) === 'special' ? (vars[diceSkin] || eq.diceVariant || 'gold') : '';
  const fParts = (eq.nickEffect || eq.nickBg || 'default').split('__');
  const nickEffect = fParts.at(0);
  const fxSpec = fParts.at(1) === 'special' ? (vars[nickEffect] || eq.fxVariant || 'gold') : '';
  const eParts = (eq.nickEmoji || '').split('__');
  const emBaseId = eParts.at(0);
  const emSpec = eParts.at(1) === 'special' ? (vars[emBaseId] || eq.emVariant || 'gold') : '';
  const displayNick = (profileData && profileData.nickname) ? profileData.nickname : (playerObj.name || 'Игрок');

  body.textContent = '';
  const topRow = document.createElement('div');
  topRow.className = 'profile-top-row';
  const dieBox = document.createElement('div');
  dieBox.className = 'profile-dice-preview';
  dieBox.style.cursor = 'default';
  dieBox.innerHTML = typeof buildMiniDieHtml === 'function' ? buildMiniDieHtml(diceSkin, diceSpec, 48, 5) : '🎲';

  const idWrap = document.createElement('div');
  idWrap.className = 'profile-identity';
  const badge = document.createElement('div');
  badge.className = 'profile-nick-badge nick-fx-' + nickEffect + (fxSpec ? (' special-' + fxSpec) : '');
  badge.style.maxWidth = '100%';
  if (nickEffect && nickEffect !== 'default' && typeof buildNickEffectLayerHtml === 'function') {
    badge.insertAdjacentHTML('beforeend', buildNickEffectLayerHtml(nickEffect, fxSpec, 7));
  }
  const strong = document.createElement('strong');
  strong.className = 'profile-nick-val';
  strong.style.cssText = 'position:relative;z-index:2;';
  strong.textContent = displayNick;
  badge.appendChild(strong);
  if (emBaseId && typeof getStatusIconHtml === 'function') {
    const em = document.createElement('span');
    em.className = 'nick-status-emoji' + (emSpec ? (' special-em-' + emSpec) : '');
    em.style.cssText = 'position:relative;z-index:2;';
    em.innerHTML = ' ' + getStatusIconHtml(emBaseId);
    badge.appendChild(em);
  }
  idWrap.appendChild(badge);
  topRow.append(dieBox, idWrap);
  body.appendChild(topRow);

  if (isGuest || !profileData) {
    const hint = document.createElement('p');
    hint.className = 'dice-hint text-center';
    hint.style.padding = '10px';
    hint.textContent = 'Гостевой профиль (статистика не сохраняется)';
    body.appendChild(hint);
  } else {
    const prog = calcLevelProgress(profileData.xp || 0);
    const xpSec = document.createElement('div');
    xpSec.className = 'mc-xp-section';
    const xpHead = document.createElement('div');
    xpHead.className = 'mc-xp-header';
    const lvlSpan = document.createElement('span');
    lvlSpan.className = 'mc-lvl-num';
    lvlSpan.textContent = 'УРОВЕНЬ ' + prog.level;
    const xpSpan = document.createElement('span');
    xpSpan.className = 'mc-xp-text';
    xpSpan.textContent = prog.currentXp + ' / ' + prog.neededXp + ' XP';
    xpHead.append(lvlSpan, xpSpan);

    const bar = document.createElement('div');
    bar.className = 'mc-xp-bar';
    const fill = document.createElement('div');
    fill.className = 'mc-xp-fill';
    fill.style.width = prog.pct + '%';
    const segs = document.createElement('div');
    segs.className = 'mc-xp-segments';
    bar.append(fill, segs);
    xpSec.append(xpHead, bar);

    const grid = document.createElement('div');
    grid.className = 'profile-stats-grid';
    Array.of(
      Array.of(profileData.gamesPlayed || 0, 'Партий'),
      Array.of(profileData.wins || 0, 'Побед'),
      Array.of(profileData.yahtzees || 0, 'Яхт'),
      Array.of(profileData.highScore || 0, 'Рекорд')
    ).forEach(pair => {
      const box = document.createElement('div');
      box.className = 'stat-box';
      const v = document.createElement('div');
      v.className = 'stat-val';
      v.textContent = String(pair.at(0));
      const l = document.createElement('div');
      l.className = 'stat-lbl';
      l.textContent = pair.at(1);
      box.append(v, l);
      grid.appendChild(box);
    });
    body.append(xpSec, grid);

    if (isUserLoggedIn() && peerId !== authState.user.uid) {
      const alreadyFriend = Boolean(authState.profile.friends && authState.profile.friends[peerId]);
      const alreadySent = Boolean(authState.profile.sentRequests && authState.profile.sentRequests[peerId]);
      if (alreadyFriend || alreadySent) {
        const b = document.createElement('span');
        b.className = 'badge';
        b.style.alignSelf = 'center';
        b.textContent = alreadyFriend ? '✓ ВЫ ДРУЗЬЯ' : '⏳ ЗАЯВКА ОТПРАВЛЕНА';
        body.appendChild(b);
      } else {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn-primary btn-sm w-full';
        addBtn.textContent = '➕ ДОБАВИТЬ В ДРУЗЬЯ';
        addBtn.addEventListener('click', () => {
          addBtn.disabled = true;
          addBtn.textContent = 'ЗАЯВКА ОТПРАВЛЕНА';
          sendFriendRequestByUid(peerId, displayNick);
        });
        body.appendChild(addBtn);
      }
    }
  }
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(body);
}
