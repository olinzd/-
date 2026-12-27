const socialState = {
  friendsData: {},
  friendRefs: {},
  inviteModalOpen: false,
  pendingInvite: null
};

function getPresenceMeta(presence) {
  if (presence === 'in_game') return { cls: 'in_game', label: 'В игре', rank: 1 };
  if (presence === 'online') return { cls: 'online', label: 'В сети', rank: 0 };
  return { cls: 'offline', label: 'Не в сети', rank: 2 };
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

async function sendFriendRequestByUid(targetUid) {
  if (!isUserLoggedIn() || !targetUid || targetUid === authState.user.uid) return;
  if (authState.profile.friends && authState.profile.friends[targetUid]) {
    showToast('Этот игрок уже у вас в друзьях');
    return;
  }
  const myUid = authState.user.uid;
  const myNick = authState.profile.nickname || authState.user.displayName || 'Игрок';
  await rtdb.ref('users/' + targetUid + '/friendRequests/' + myUid).set({
    uid: myUid,
    name: myNick,
    ts: Date.now()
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
  const snap = await rtdb.ref('friendCodes/' + code).get();
  if (!snap.exists()) {
    showToast('Игрок с ID ' + code + ' не найден');
    return;
  }
  await sendFriendRequestByUid(snap.val());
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

function renderFriendsSectionUI() {
  const sec = document.getElementById('profile-friends-section');
  if (!sec || !isUserLoggedIn()) return;

  const p = authState.profile;
  const reqs = Object.values(p.friendRequests || {});
  const friendUids = Object.keys(p.friends || {});
  syncFriendsLiveListeners(friendUids);

  let reqsHtml = '';
  if (reqs.length > 0) {
    reqsHtml += '<div class="friends-list" style="margin-bottom:6px;">';
    reqs.forEach(r => {
      reqsHtml +=
        '<div class="friend-row" style="border-color:var(--accent-primary);">' +
          '<span class="friend-name">📩 Заявка: ' + r.name + '</span>' +
          '<div class="friend-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-acc-fr="' + r.uid + '">✓</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-dec-fr="' + r.uid + '">✕</button>' +
          '</div>' +
        '</div>';
    });
    reqsHtml += '</div>';
  }

  sec.innerHTML =
    '<span class="field-label">ДРУЗЬЯ (' + friendUids.length + ')</span>' +
    '<div class="friend-add-bar">' +
      '<input type="text" id="inp-friend-code" class="friend-code-inp" maxlength="6" placeholder="ID ДРУГА">' +
      '<button type="button" id="btn-paste-friend-id" class="btn btn-secondary btn-sm">ВСТАВИТЬ</button>' +
      '<button type="button" id="btn-add-friend-id" class="btn btn-primary btn-sm">ДОБАВИТЬ</button>' +
    '</div>' +
    reqsHtml +
    '<div id="friends-live-list" class="friends-list"></div>';

  sec.querySelector('#btn-paste-friend-id')?.addEventListener('click', async () => {
    try {
      const txt = await navigator.clipboard.readText();
      const inp = sec.querySelector('#inp-friend-code');
      if (inp && txt) inp.value = txt.trim().slice(0, 6).toUpperCase();
    } catch (e) {
      showToast('Вставьте код вручную (Ctrl+V)');
    }
  });
  sec.querySelector('#btn-add-friend-id')?.addEventListener('click', () => {
    const inp = sec.querySelector('#inp-friend-code');
    if (inp) sendFriendRequestByCode(inp.value);
  });
  sec.querySelectorAll('[data-acc-fr]').forEach(b => b.addEventListener('click', () => acceptFriendRequest(b.dataset.accFr)));
  sec.querySelectorAll('[data-dec-fr]').forEach(b => b.addEventListener('click', () => declineFriendRequest(b.dataset.decFr)));

  renderFriendsListRows();
}
function getSortedFriendsEntries() {
  if (!isUserLoggedIn() || !authState.profile.friends) return [];
  const uids = Object.keys(authState.profile.friends);
  return uids.map(uid => {
    const data = socialState.friendsData[uid] || { uid, nickname: 'Игрок', presence: 'offline' };
    const meta = getPresenceMeta(data.presence);
    return { uid, data, meta };
  }).sort((a, b) => a.meta.rank - b.meta.rank);
}

function renderFriendsListRows() {
  const list = document.getElementById('friends-live-list');
  if (!list) return;
  const entries = getSortedFriendsEntries();

  if (entries.length === 0) {
    list.innerHTML = '<p class="dice-hint" style="text-align:left;">Список друзей пуст. Введите 6-значный ID друга выше.</p>';
    return;
  }

  list.innerHTML = '';
  entries.forEach(({ uid, data, meta }) => {
    const row = document.createElement('div');
    row.className = 'friend-row';
    const name = data.nickname || 'Игрок';
    row.innerHTML =
      '<div class="friend-info">' +
        '<span class="friend-status-dot ' + meta.cls + '"></span>' +
        '<div class="friend-name-col">' +
          '<span class="friend-name"></span>' +
          '<span class="friend-state-txt">' + meta.label + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="friend-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-trade-uid="' + uid + '">🔄 ТРЕЙД</button>' +
      '</div>';
    row.querySelector('.friend-name').textContent = name;
    row.querySelector('[data-trade-uid]')?.addEventListener('click', () => openTradeComposer(uid, data, null));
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
    if (Date.now() - (inv.ts || 0) < 120000) {
      socialState.pendingInvite = inv;
      const modal = document.getElementById('modal-room-invite');
      const txt = document.getElementById('room-invite-text');
      if (txt) txt.textContent = 'Игрок ' + inv.fromName + ' приглашает вас в комнату ' + inv.code;
      modal?.classList.add('active');
    }
  }

  if (profile.tradeOffer && profile.tradeOffer.fromUid) {
    openIncomingTradeReview(profile.tradeOffer);
  }
}

function buildTradeItemsSelectGrid(itemsList, variantsMap, selectedSet, onToggle) {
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
      if (typeof onToggle === 'function') onToggle();
    });
    grid.appendChild(btn);
  });

  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);
  return grid;
}

async function openTradeComposer(friendUid, friendData, initialOffer = null) {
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

  const myOwned = Array.isArray(authState.profile.ownedItems) ? authState.profile.ownedItems : [];
  const theirOwned = Array.isArray(targetProfile.ownedItems) ? targetProfile.ownedItems : [];

  const mySelected = new Set(initialOffer ? (initialOffer.wantItems || []) : []);
  const theirSelected = new Set(initialOffer ? (initialOffer.giveItems || []) : []);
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

function formatTradeListHtml(itemsArr, varsMap) {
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
      '<div class="trade-col-box"><div class="trade-col-title">ВЫ ОТДАЁТЕ:</div>' + formatTradeListHtml(offer.wantItems, offer.wantVars) + '</div>' +
      '<div class="trade-col-box"><div class="trade-col-title">ВЫ ПОЛУЧАЕТЕ:</div>' + formatTradeListHtml(offer.giveItems, offer.giveVars) + '</div>' +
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
  const sOwned = Array.isArray(sData.ownedItems) ? [...sData.ownedItems] : [];
  const mOwned = Array.isArray(authState.profile.ownedItems) ? [...authState.profile.ownedItems] : [];

  const giveItems = offer.giveItems || [];
  const wantItems = offer.wantItems || [];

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
    sendFriendRequestByUid(peerId);
  });
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(body);
}

