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

  let incHtml = '<div class="req-group-title">ВХОДЯЩИЕ ЗАПРОСЫ (' + incomingReqs.length + ')</div>';
  if (incomingReqs.length === 0) {
    incHtml += '<p class="dice-hint" style="text-align:left;margin-bottom:10px;">Нет входящих запросов в друзья</p>';
  } else {
    incHtml += '<div class="friends-list" style="margin-bottom:12px;">';
    incomingReqs.forEach(r => {
      incHtml +=
        '<div class="friend-row" style="border-color:var(--accent-primary);">' +
          '<span class="friend-name">' + (r.name || 'Игрок') + '</span>' +
          '<div class="friend-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-acc-fr="' + r.uid + '">✓ ПРИНЯТЬ</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-dec-fr="' + r.uid + '">✕</button>' +
          '</div>' +
        '</div>';
    });
    incHtml += '</div>';
  }

  let sentHtml = '<div class="req-group-title">ОТПРАВЛЕННЫЕ ЗАПРОСЫ (' + sentReqs.length + ')</div>';
  if (sentReqs.length === 0) {
    sentHtml += '<p class="dice-hint" style="text-align:left;">Нет исходящих запросов</p>';
  } else {
    sentHtml += '<div class="friends-list">';
    sentReqs.forEach(s => {
      sentHtml +=
        '<div class="friend-row">' +
          '<span class="friend-name">' + (s.name || 'Игрок') + '</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-can-fr="' + s.uid + '">ОТМЕНИТЬ</button>' +
        '</div>';
    });
    sentHtml += '</div>';
  }

  box.innerHTML = '<div>' + incHtml + '</div><div>' + sentHtml + '</div>';
  box.querySelectorAll('[data-acc-fr]').forEach(b => b.addEventListener('click', () => acceptFriendRequest(b.dataset.accFr)));
  box.querySelectorAll('[data-dec-fr]').forEach(b => b.addEventListener('click', () => declineFriendRequest(b.dataset.decFr)));
  box.querySelectorAll('[data-can-fr]').forEach(b => b.addEventListener('click', () => cancelSentFriendRequest(b.dataset.canFr)));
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
  if (ar.status === 'playing' && myUid && members.includes(myUid)) {
    return code;
  }
  return '';
}

function renderFriendsListRows() {
  const list = document.getElementById('friends-live-list');
  if (!list) return;
  const entries = getSortedFriendsEntries();

  if (entries.length === 0) {
    list.innerHTML = '<p class="dice-hint" style="text-align:left;">Список друзей пуст. Введите 6-значный ID друга выше.</p>';
    return;
  }

  const inMatch = isCurrentlyInMatch();
  list.innerHTML = '';

  entries.forEach(({ uid, data, meta }) => {
    const row = document.createElement('div');
    row.className = 'friend-row';
    const name = data.nickname || 'Игрок';
    const joinCode = !inMatch ? getJoinableFriendRoomCode(data) : '';

    let actionsHtml = '';
    if (joinCode) {
      actionsHtml += '<button type="button" class="btn btn-primary btn-sm" title="Подключиться к игре" data-join-fr-room="' + joinCode + '">🎮 ПОДКЛЮЧИТЬСЯ</button>';
    }
    if (!inMatch) {
      if (net.roomCode && data.presence === 'online') {
        actionsHtml += '<button type="button" class="btn btn-secondary btn-sm" title="Пригласить в комнату" data-inv-uid="' + uid + '">📩</button>';
      }
      actionsHtml += '<button type="button" class="btn btn-secondary btn-sm" title="Обмен предметами" data-trade-uid="' + uid + '">🔄 ТРЕЙД</button>';
    }
    actionsHtml += '<button type="button" class="btn btn-secondary btn-sm" title="Удалить из друзей" data-del-uid="' + uid + '">🗑️</button>';

    row.innerHTML =
      '<div class="friend-info">' +
        '<span class="friend-status-dot ' + meta.cls + '"></span>' +
        '<div class="friend-name-col">' +
          '<span class="friend-name"></span>' +
          '<span class="friend-state-txt">' + meta.label + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="friend-actions">' + actionsHtml + '</div>';

    row.querySelector('.friend-name').textContent = name;
    row.querySelector('[data-join-fr-room]')?.addEventListener('click', (e) => {
      const targetCode = e.currentTarget.dataset.joinFrRoom;
      socialState.friendsModalOpen = false;
      document.getElementById('modal-friends')?.classList.remove('active');
      if (typeof openModeSetup === 'function') openModeSetup('online');
      if (typeof joinOnlineRoom === 'function') joinOnlineRoom(targetCode);
    });
    row.querySelector('[data-inv-uid]')?.addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
      await rtdb.ref('users/' + uid + '/roomInvite').set({
        fromUid: authState.user.uid, fromName: myNick, code: net.roomCode, ts: Date.now()
      }).catch(() => {});
      showToast('Приглашение отправлено!');
    });
    row.querySelector('[data-trade-uid]')?.addEventListener('click', () => {
      document.getElementById('modal-friends')?.classList.remove('active');
      openTradeComposer(uid, data, null);
    });
    row.querySelector('[data-del-uid]')?.addEventListener('click', () => removeFriendByUid(uid));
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
  if (entries.length === 0) {
    list.innerHTML = '<p class="dice-hint text-center">У вас пока нет добавленных друзей.</p>';
    return;
  }

  list.innerHTML = '';
  entries.forEach(({ uid, data, meta }) => {
    const canInvite = data.presence === 'online';
    const btnText = data.presence === 'in_game' ? 'В ИГРЕ' : (canInvite ? 'ПРИГЛАСИТЬ' : 'ОФЛАЙН');
    const row = document.createElement('div');
    row.className = 'friend-row';
    row.innerHTML =
      '<div class="friend-info">' +
        '<span class="friend-status-dot ' + meta.cls + '"></span>' +
        '<div class="friend-name-col">' +
          '<span class="friend-name"></span>' +
          '<span class="friend-state-txt">' + meta.label + '</span>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-primary btn-sm" ' + (canInvite ? '' : 'disabled') + '>' + btnText + '</button>';
    row.querySelector('.friend-name').textContent = data.nickname || 'Игрок';
    const btn = row.querySelector('button');
    if (canInvite && btn) {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'ОТПРАВЛЕНО';
        const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
        await rtdb.ref('users/' + uid + '/roomInvite').set({
          fromUid: authState.user.uid,
          fromName: myNick,
          code: net.roomCode,
          ts: Date.now()
        }).catch(() => {});
        showToast('Приглашение отправлено!');
      });
    }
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
      const modal = document.getElementById('modal-room-invite');
      const txt = document.getElementById('room-invite-text');
      if (txt) txt.textContent = 'Игрок ' + inv.fromName + ' приглашает вас в комнату ' + inv.code;
      modal?.classList.add('active');
    }
  }

  if (profile.tradeOffer && profile.tradeOffer.fromUid && !isCurrentlyInMatch()) {
    openIncomingTradeReview(profile.tradeOffer);
  }
}
function buildTradeItemsSelectGrid(itemsList, variantsMap, selectedSet) {
  const grid = document.createElement('div');
  grid.className = 'trade-items-grid';
  if (!itemsList || itemsList.length === 0) {
    grid.innerHTML = '<p class="dice-hint" style="grid-column:1/-1;">Нет предметов</p>';
    return grid;
  }

  itemsList.forEach(invKey => {
    const parsed = parseInventoryKey(invKey);
    const meta = getCosmeticById(parsed.baseId);
    if (!meta) return;
    const specVar = parsed.isSpecial ? ((variantsMap && variantsMap[parsed.baseId]) || 'gold') : null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'trade-pick-btn' + (selectedSet.has(invKey) ? ' selected' : '');
    btn.innerHTML =
      '<div>' + getItemVisualHtml(meta, specVar) + '</div>' +
      '<span class="tp-name">' + getFullItemTitle(meta) + (parsed.isSpecial ? ' ✦' : '') + '</span>';

    btn.addEventListener('click', () => {
      if (selectedSet.has(invKey)) selectedSet.delete(invKey);
      else selectedSet.add(invKey);
      btn.classList.toggle('selected', selectedSet.has(invKey));
    });
    grid.appendChild(btn);
  });

  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);
  return grid;
}

async function openTradeComposer(friendUid, friendData, initialOffer = null) {
  if (isCurrentlyInMatch()) {
    showToast('Нельзя отправлять трейды во время партии');
    return;
  }
  const modal = document.getElementById('modal-trade');
  const body = document.getElementById('trade-modal-body');
  if (!modal || !body || !isUserLoggedIn()) return;

  let targetProfile = friendData;
  if (!targetProfile || !targetProfile.ownedItems) {
    const snap = await rtdb.ref('users/' + friendUid).get();
    if (snap.exists()) targetProfile = snap.val();
  }
  if (!targetProfile) {
    showToast('Не удалось загрузить инвентарь друга');
    return;
  }

  const myOwned = Array.isArray(authState.profile.ownedItems) ? authState.profile.ownedItems : Array.of();
  const theirOwned = Array.isArray(targetProfile.ownedItems) ? targetProfile.ownedItems : Array.of();

  const mySelected = new Set(initialOffer ? (initialOffer.wantItems || Array.of()) : Array.of());
  const theirSelected = new Set(initialOffer ? (initialOffer.giveItems || Array.of()) : Array.of());
  const friendName = targetProfile.nickname || 'Друг';

  body.innerHTML =
    '<div class="trade-split-grid">' +
      '<div class="trade-col-box" id="trade-col-mine"><div class="trade-col-title">ВЫ ОТДАЁТЕ:</div></div>' +
      '<div class="trade-col-box" id="trade-col-theirs"><div class="trade-col-title">ВЫ ПОЛУЧАЕТЕ (' + friendName + '):</div></div>' +
    '</div>' +
    '<button type="button" id="btn-send-trade-offer" class="btn btn-primary btn-lg w-full">ОТПРАВИТЬ ТРЕЙД</button>';

  body.querySelector('#trade-col-mine').appendChild(
    buildTradeItemsSelectGrid(myOwned, authState.profile.specialVariants, mySelected)
  );
  body.querySelector('#trade-col-theirs').appendChild(
    buildTradeItemsSelectGrid(theirOwned, targetProfile.specialVariants, theirSelected)
  );

  body.querySelector('#btn-send-trade-offer')?.addEventListener('click', async () => {
    if (mySelected.size === 0 && theirSelected.size === 0) {
      showToast('Выберите хотя бы один предмет для обмена');
      return;
    }
    const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
    const myVars = {};
    mySelected.forEach(k => {
      const p = parseInventoryKey(k);
      if (p.isSpecial) myVars[p.baseId] = getProfileSpecialVariant(authState.profile, p.baseId) || 'gold';
    });
    const theirVars = {};
    theirSelected.forEach(k => {
      const p = parseInventoryKey(k);
      if (p.isSpecial) theirVars[p.baseId] = getProfileSpecialVariant(targetProfile, p.baseId) || 'gold';
    });

    await rtdb.ref('users/' + friendUid + '/tradeOffer').set({
      fromUid: authState.user.uid,
      fromName: myNick,
      giveItems: Array.from(mySelected),
      giveVars: myVars,
      wantItems: Array.from(theirSelected),
      wantVars: theirVars,
      isCounter: Boolean(initialOffer),
      ts: Date.now()
    }).catch(() => {});

    modal.classList.remove('active');
    showToast('Предложение обмена отправлено!');
  });

  modal.classList.add('active');
}
function formatTradeListHtml(itemsArr) {
  if (!itemsArr || itemsArr.length === 0) return '<p class="dice-hint">Ничего (Подарок)</p>';
  return itemsArr.map(k => {
    const p = parseInventoryKey(k);
    const m = getCosmeticById(p.baseId);
    const title = m ? getFullItemTitle(m) : k;
    return '<div style="font-size:13px;font-weight:800;">• ' + title + (p.isSpecial ? ' ✦' : '') + '</div>';
  }).join('');
}

function openIncomingTradeReview(offer) {
  const modal = document.getElementById('modal-trade');
  const body = document.getElementById('trade-modal-body');
  if (!modal || !body || !isUserLoggedIn()) return;

  const myUid = authState.user.uid;
  const headerTxt = offer.isCounter
    ? 'Игрок <strong>' + offer.fromName + '</strong> изменил условия обмена:'
    : 'Игрок <strong>' + offer.fromName + '</strong> предлагает обмен:';

  body.innerHTML =
    '<p class="dice-hint" style="text-align:left;">' + headerTxt + '</p>' +
    '<div class="trade-split-grid">' +
      '<div class="trade-col-box"><div class="trade-col-title">ВЫ ОТДАЁТЕ:</div>' + formatTradeListHtml(offer.wantItems) + '</div>' +
      '<div class="trade-col-box"><div class="trade-col-title">ВЫ ПОЛУЧАЕТЕ:</div>' + formatTradeListHtml(offer.giveItems) + '</div>' +
    '</div>' +
    '<div class="trade-actions-bar">' +
      '<button type="button" id="btn-trade-accept" class="btn btn-primary">✓ ПРИНЯТЬ</button>' +
      '<button type="button" id="btn-trade-counter" class="btn btn-luck">✏️ ИЗМЕНИТЬ</button>' +
      '<button type="button" id="btn-trade-decline" class="btn btn-secondary">✕ ОТКЛОНИТЬ</button>' +
    '</div>';

  body.querySelector('#btn-trade-accept')?.addEventListener('click', async () => {
    await executeAtomicTradeSwap(offer);
    await rtdb.ref('users/' + myUid + '/tradeOffer').remove().catch(() => {});
    modal.classList.remove('active');
  });

  body.querySelector('#btn-trade-counter')?.addEventListener('click', async () => {
    await rtdb.ref('users/' + myUid + '/tradeOffer').remove().catch(() => {});
    openTradeComposer(offer.fromUid, null, offer);
  });

  body.querySelector('#btn-trade-decline')?.addEventListener('click', async () => {
    await rtdb.ref('users/' + myUid + '/tradeOffer').remove().catch(() => {});
    modal.classList.remove('active');
    showToast('Обмен отклонён');
  });

  modal.classList.add('active');
}

async function executeAtomicTradeSwap(offer) {
  const myUid = authState.user.uid;
  const senderSnap = await rtdb.ref('users/' + offer.fromUid).get();
  if (!senderSnap.exists()) { showToast('Игрок не найден'); return; }

  const sData = senderSnap.val();
  const sOwned = Array.isArray(sData.ownedItems) ? Array.of(...sData.ownedItems) : Array.of();
  const mOwned = Array.isArray(authState.profile.ownedItems) ? Array.of(...authState.profile.ownedItems) : Array.of();

  const giveItems = offer.giveItems || Array.of();
  const wantItems = offer.wantItems || Array.of();

  if (!giveItems.every(k => sOwned.includes(k)) || !wantItems.every(k => mOwned.includes(k))) {
    showToast('Один из предметов уже недоступен для обмена');
    return;
  }

  const nextSOwned = sOwned.filter(k => !giveItems.includes(k)).concat(wantItems.filter(k => !sOwned.includes(k)));
  const nextMOwned = mOwned.filter(k => !wantItems.includes(k)).concat(giveItems.filter(k => !mOwned.includes(k)));

  const nextSVars = Object.assign({}, sData.specialVariants, offer.wantVars || {});
  const nextMVars = Object.assign({}, authState.profile.specialVariants, offer.giveVars || {});

  await rtdb.ref('users/' + offer.fromUid).update({ ownedItems: nextSOwned, specialVariants: nextSVars }).catch(() => {});
  await rtdb.ref('users/' + myUid).update({ ownedItems: nextMOwned, specialVariants: nextMVars }).catch(() => {});
  if (typeof sound !== 'undefined' && sound.combo) sound.combo();
  showToast('Обмен успешно завершён!');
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
  const prog = calcLevelProgress(profileData ? (profileData.xp || 0) : 0);

  const dieHtml = typeof buildMiniDieHtml === 'function' ? buildMiniDieHtml(diceSkin, diceSpec, 48, 5) : '🎲';
  const fxLayer = (nickEffect && nickEffect !== 'default' && typeof buildNickEffectLayerHtml === 'function')
    ? buildNickEffectLayerHtml(nickEffect, fxSpec, 7) : '';
  const emHtml = (emBaseId && typeof getStatusIconHtml === 'function')
    ? '<span class="nick-status-emoji' + (emSpec ? (' special-em-' + emSpec) : '') + '" style="position:relative;z-index:2;"> ' + getStatusIconHtml(emBaseId) + '</span>' : '';

  let friendBtnHtml = '';
  if (!isGuest && isUserLoggedIn() && peerId !== authState.user.uid) {
    const alreadyFriend = Boolean(authState.profile.friends && authState.profile.friends[peerId]);
    const alreadySent = Boolean(authState.profile.sentRequests && authState.profile.sentRequests[peerId]);
    if (alreadyFriend) {
      friendBtnHtml = '<span class="badge" style="align-self:center;">✓ ВЫ ДРУЗЬЯ</span>';
    } else if (alreadySent) {
      friendBtnHtml = '<span class="badge" style="align-self:center;">⏳ ЗАЯВКА ОТПРАВЛЕНА</span>';
    } else {
      friendBtnHtml = '<button type="button" id="btn-modal-add-friend" class="btn btn-primary btn-sm w-full">➕ ДОБАВИТЬ В ДРУЗЬЯ</button>';
    }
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
    sendFriendRequestByUid(peerId, displayNick);
  });
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(body);
}
