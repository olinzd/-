const tradeState = {
  modalOpen: false,
  sortBy: 'rarity',
  sortAsc: false,
  liveOffers: {},
  liveRef: null,
  liveUid: ''
};

function ensureTradeListener() {
  if (!isUserLoggedIn()) {
    if (tradeState.liveRef) {
      tradeState.liveRef.off();
      tradeState.liveRef = null;
    }
    tradeState.liveUid = '';
    tradeState.liveOffers = {};
    return;
  }

  const myUid = authState.user.uid;
  if (tradeState.liveUid === myUid && tradeState.liveRef) return;

  if (tradeState.liveRef) tradeState.liveRef.off();
  tradeState.liveUid = myUid;
  tradeState.liveOffers = {};

  const ref = rtdb.ref('trades').orderByChild('toUid').equalTo(myUid);
  tradeState.liveRef = ref;
  ref.on('value', (snap) => {
    const map = {};
    if (snap.exists()) {
      snap.forEach(ch => {
        const val = ch.val();
        if (val && val.status === 'pending') {
          map[ch.key] = Object.assign({ id: ch.key }, val);
        }
      });
    }
    tradeState.liveOffers = map;
    updateTradesNavButtons();
    if (tradeState.modalOpen && document.getElementById('modal-trade')?.classList.contains('active')) {
      const hasReview = Boolean(document.querySelector('#trade-modal-body .trade-actions-bar'));
      if (!hasReview) openTradesModal();
    }
  });
}

function getAllIncomingTrades() {
  ensureTradeListener();
  const merged = Object.assign({}, tradeState.liveOffers);
  if (isUserLoggedIn() && authState.profile && authState.profile.tradeOffers) {
    Object.entries(authState.profile.tradeOffers).forEach(([k, v]) => {
      if (v && !merged[k]) merged[k] = Object.assign({ id: k }, v);
    });
  }
  return Object.values(merged).filter(Boolean).sort((a, b) => (b.ts || 0) - (a.ts || 0));
}


function refreshProfileCombinedBadge() {
  if (!isUserLoggedIn()) {
    Array.of('pc-profile-active-badge', 'ios-profile-active-badge').forEach(id => {
      document.getElementById(id)?.classList.add('hidden');
    });
    return;
  }
  const activeGames = Number(window._awayActiveRoomsCount) || 0;
  const tradesCount = getAllIncomingTrades().length;
  const friendReqsCount = authState.profile && authState.profile.friendRequests
    ? Object.keys(authState.profile.friendRequests).length
    : 0;
  const totalNotifs = activeGames + tradesCount + friendReqsCount;

  Array.of('pc-profile-active-badge', 'ios-profile-active-badge').forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(totalNotifs);
    el.classList.toggle('hidden', totalNotifs <= 0);
  });
}

function updateTradesNavButtons() {
  const logged = isUserLoggedIn();
  const offers = logged ? getAllIncomingTrades() : Array.of();
  const count = offers.length;

  Array.of('btn-pc-trades', 'btn-profile-open-trades', 'btn-mob-hub-trades').forEach(id => {
    document.getElementById(id)?.classList.toggle('hidden', !logged);
  });

  Array.of('pc-trades-badge', 'prof-trades-badge', 'mob-hub-trades-badge').forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(count);
    el.classList.toggle('hidden', count === 0);
  });

  refreshProfileCombinedBadge();
}

function sortTradeInventoryKeys(itemsList) {
  const entries = (itemsList || Array.of()).map((invKey, idx) => {
    const parsed = parseInventoryKey(invKey);
    const meta = getCosmeticById(parsed.baseId);
    const chance = meta ? getItemDropChance(meta, parsed.isSpecial) : 100;
    const title = meta ? getFullItemTitle(meta) : invKey;
    return { invKey, idx, chance, title };
  });

  entries.sort((a, b) => {
    let cmp = 0;
    if (tradeState.sortBy === 'rarity') {
      cmp = a.chance - b.chance;
    } else if (tradeState.sortBy === 'newest') {
      cmp = b.idx - a.idx;
    } else if (tradeState.sortBy === 'alpha') {
      cmp = a.title.localeCompare(b.title, 'ru');
    }
    return tradeState.sortAsc ? -cmp : cmp;
  });

  return entries.map(e => e.invKey);
}


function buildTradeItemsSelectGrid(itemsList, variantsMap, selectedSet, recipientOwnedSet) {
  const grid = document.createElement('div');
  grid.className = 'trade-items-grid';
  const sortedKeys = sortTradeInventoryKeys(itemsList);

  if (sortedKeys.length === 0) {
    const p = document.createElement('p');
    p.className = 'dice-hint';
    p.style.gridColumn = '1 / -1';
    p.textContent = 'Нет предметов';
    grid.appendChild(p);
    return grid;
  }

  sortedKeys.forEach(invKey => {
    const parsed = parseInventoryKey(invKey);
    const meta = getCosmeticById(parsed.baseId);
    if (!meta) return;
    const rarObj = RARITIES[meta.rarity] || RARITIES.base;
    const specVar = parsed.isSpecial ? ((variantsMap && variantsMap[parsed.baseId]) || 'gold') : null;
    const alreadyHas = Boolean(recipientOwnedSet && recipientOwnedSet.has(invKey));

    if (alreadyHas && selectedSet.has(invKey)) {
      selectedSet.delete(invKey);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.disabled = alreadyHas;
    btn.className = 'trade-pick-btn rarity-' + meta.rarity + (parsed.isSpecial ? (' special-card-' + specVar) : '') + (selectedSet.has(invKey) ? ' selected' : '');
    btn.style.setProperty('--rarity-color', rarObj.color);
    btn.style.borderColor = selectedSet.has(invKey) ? '#22C55E' : rarObj.color;

    if (alreadyHas) {
      btn.style.opacity = '0.36';
      btn.style.filter = 'grayscale(1)';
      btn.style.cursor = 'not-allowed';
    }

    const iconWrap = document.createElement('div');
    iconWrap.innerHTML = getItemVisualHtml(meta, specVar);
    const lbl = document.createElement('span');
    lbl.className = 'tp-name';
    lbl.textContent = getFullItemTitle(meta) + (parsed.isSpecial ? ' ✦' : '') + (alreadyHas ? ' (Уже есть)' : '');
    btn.append(iconWrap, lbl);

    if (!alreadyHas) {
      btn.addEventListener('click', () => {
        if (selectedSet.has(invKey)) selectedSet.delete(invKey);
        else selectedSet.add(invKey);
        btn.classList.toggle('selected', selectedSet.has(invKey));
        btn.style.borderColor = selectedSet.has(invKey) ? '#22C55E' : rarObj.color;
      });
    }
    grid.appendChild(btn);
  });

  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);
  return grid;
}


function buildTradeSortToolbar(onChangeCb) {
  const bar = document.createElement('div');
  bar.className = 'trade-toolbar';

  const left = document.createElement('div');
  left.className = 'trade-sort-group';
  const lbl = document.createElement('span');
  lbl.className = 'field-label';
  lbl.style.margin = '0 4px 0 0';
  lbl.textContent = 'Сортировка:';
  left.appendChild(lbl);

  Array.of(
    { id: 'rarity', label: 'По редкости' },
    { id: 'newest', label: 'По новизне' },
    { id: 'alpha', label: 'По алфавиту' }
  ).forEach(opt => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'picker-sort-btn' + (tradeState.sortBy === opt.id ? ' active' : '');
    b.textContent = opt.label;
    b.addEventListener('click', () => {
      tradeState.sortBy = opt.id;
      onChangeCb();
    });
    left.appendChild(b);
  });

  const dirBtn = document.createElement('button');
  dirBtn.type = 'button';
  dirBtn.className = 'btn btn-secondary btn-sm';
  dirBtn.textContent = tradeState.sortAsc ? '↑ ПО ВОЗРАСТАНИЮ' : '↓ ПО УБЫВАНИЮ';
  dirBtn.addEventListener('click', () => {
    tradeState.sortAsc = !tradeState.sortAsc;
    onChangeCb();
  });

  bar.append(left, dirBtn);
  return bar;
}


function openTradesModal() {
  if (!isUserLoggedIn()) return;
  const modal = document.getElementById('modal-trade');
  const body = document.getElementById('trade-modal-body');
  if (!modal || !body) return;

  tradeState.modalOpen = true;
  const offers = getAllIncomingTrades();

  body.textContent = '';

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;';
  const title = document.createElement('span');
  title.className = 'field-label';
  title.style.margin = '0';
  title.textContent = 'ВХОДЯЩИЕ ПРЕДЛОЖЕНИЯ ОБМЕНА (' + offers.length + ')';

  const newBtn = document.createElement('button');
  newBtn.type = 'button';
  newBtn.className = 'btn btn-primary btn-sm';
  newBtn.textContent = '➕ ВЫБРАТЬ ДРУГА ДЛЯ ТРЕЙДА';
  newBtn.addEventListener('click', () => {
    tradeState.modalOpen = false;
    modal.classList.remove('active');
    if (typeof openFriendsModal === 'function') openFriendsModal('list');
  });
  topRow.append(title, newBtn);
  body.appendChild(topRow);

  if (offers.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'dice-hint text-center';
    empty.style.padding = '18px 0';
    empty.textContent = 'У вас нет активных входящих трейдов. Нажмите кнопку выше, чтобы предложить обмен другу.';
    body.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'friends-list';
    list.style.maxHeight = '420px';


    offers.forEach(off => {
      const row = document.createElement('div');
      row.className = 'friend-row';
      row.style.borderColor = 'var(--accent-primary)';

      const info = document.createElement('div');
      info.className = 'friend-name-col';
      const nm = document.createElement('span');
      nm.className = 'friend-name';
      nm.textContent = (off.isCounter ? '✏️ Контр-оффер от ' : '🔄 Предложение от ') + (off.fromName || 'Игрок');
      const sub = document.createElement('span');
      sub.className = 'friend-state-txt';
      sub.textContent = 'Отдаёте: ' + (off.wantItems?.length || 0) + ' шт. • Получаете: ' + (off.giveItems?.length || 0) + ' шт.';
      info.append(nm, sub);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn-primary btn-sm';
      openBtn.textContent = 'ОТКРЫТЬ';
      openBtn.addEventListener('click', () => openIncomingTradeReview(off));

      row.append(info, openBtn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  modal.classList.add('active');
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
  const myOwnedSet = new Set(myOwned);
  const theirOwnedSet = new Set(theirOwned);

  const mySelected = new Set(initialOffer ? (initialOffer.wantItems || Array.of()) : Array.of());
  const theirSelected = new Set(initialOffer ? (initialOffer.giveItems || Array.of()) : Array.of());
  const friendName = targetProfile.nickname || 'Друг';


  function renderComposerGrids() {
    body.textContent = '';
    body.appendChild(buildTradeSortToolbar(renderComposerGrids));

    const split = document.createElement('div');
    split.className = 'trade-split-grid';

    const colMine = document.createElement('div');
    colMine.className = 'trade-col-box';
    const tMine = document.createElement('div');
    tMine.className = 'trade-col-title';
    tMine.textContent = 'ВЫ ОТДАЁТЕ:';
    colMine.append(tMine, buildTradeItemsSelectGrid(myOwned, authState.profile.specialVariants, mySelected, theirOwnedSet));

    const colTheirs = document.createElement('div');
    colTheirs.className = 'trade-col-box';
    const tTheirs = document.createElement('div');
    tTheirs.className = 'trade-col-title';
    tTheirs.textContent = 'ВЫ ПОЛУЧАЕТЕ (' + friendName + '):';
    colTheirs.append(tTheirs, buildTradeItemsSelectGrid(theirOwned, targetProfile.specialVariants, theirSelected, myOwnedSet));

    split.append(colMine, colTheirs);
    body.appendChild(split);

    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'btn btn-primary btn-lg w-full';
    sendBtn.textContent = 'ОТПРАВИТЬ ТРЕЙД';
    sendBtn.addEventListener('click', async () => {
      if (mySelected.size === 0 && theirSelected.size === 0) {
        showToast('Выберите хотя бы один предмет для обмена');
        return;
      }
      sendBtn.disabled = true;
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

      const offerId = authState.user.uid + '_' + Date.now();
      const payload = {
        id: offerId,
        status: 'pending',
        fromUid: authState.user.uid,
        toUid: friendUid,
        fromName: myNick,
        giveItems: Array.from(mySelected),
        giveVars: myVars,
        wantItems: Array.from(theirSelected),
        wantVars: theirVars,
        isCounter: Boolean(initialOffer),
        ts: Date.now()
      };

      try {
        await rtdb.ref('trades/' + offerId).set(payload);
        rtdb.ref('users/' + friendUid + '/tradeOffers/' + offerId).set(payload).catch(() => {});
        tradeState.modalOpen = false;
        modal.classList.remove('active');
        showToast('Предложение обмена отправлено!');
      } catch (err) {
        sendBtn.disabled = false;
        showToast('Ошибка отправки трейда');
      }
    });
    body.appendChild(sendBtn);
  }

  tradeState.modalOpen = true;
  renderComposerGrids();
  modal.classList.add('active');
}


function fillTradeItemsReviewBox(boxEl, itemsArr, varsMap) {
  if (!itemsArr || itemsArr.length === 0) {
    const p = document.createElement('p');
    p.className = 'dice-hint';
    p.textContent = 'Ничего (Подарок)';
    boxEl.appendChild(p);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'trade-items-grid';

  itemsArr.forEach(k => {
    const p = parseInventoryKey(k);
    const m = getCosmeticById(p.baseId);
    if (!m) return;
    const rarObj = RARITIES[m.rarity] || RARITIES.base;
    const specVar = p.isSpecial
      ? ((varsMap && varsMap[p.baseId]) || (isUserLoggedIn() ? getProfileSpecialVariant(authState.profile, p.baseId) : null) || 'gold')
      : null;

    const card = document.createElement('div');
    card.className = 'trade-pick-btn rarity-' + m.rarity + (p.isSpecial ? (' special-card-' + specVar) : '');
    card.style.cursor = 'default';
    card.style.setProperty('--rarity-color', rarObj.color);
    card.style.borderColor = rarObj.color;

    const iconWrap = document.createElement('div');
    iconWrap.innerHTML = getItemVisualHtml(m, specVar);

    const lbl = document.createElement('span');
    lbl.className = 'tp-name';
    lbl.textContent = getFullItemTitle(m) + (p.isSpecial ? ' ✦' : '');

    card.append(iconWrap, lbl);
    grid.appendChild(card);
  });

  boxEl.appendChild(grid);
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);
}

async function removeTradeOfferEverywhere(myUid, offerKey) {
  delete tradeState.liveOffers[offerKey];
  await rtdb.ref('trades/' + offerKey).remove().catch(() => {});
  await rtdb.ref('users/' + myUid + '/tradeOffers/' + offerKey).remove().catch(() => {});
  updateTradesNavButtons();
}


function openIncomingTradeReview(offer) {
  const modal = document.getElementById('modal-trade');
  const body = document.getElementById('trade-modal-body');
  if (!modal || !body || !isUserLoggedIn()) return;

  const myUid = authState.user.uid;
  const offerKey = offer.id || offer.fromUid;
  tradeState.modalOpen = true;
  body.textContent = '';

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'btn-link';
  backBtn.style.alignSelf = 'flex-start';
  backBtn.textContent = '← КО ВСЕМ ТРЕЙДАМ';
  backBtn.addEventListener('click', openTradesModal);
  body.appendChild(backBtn);

  const hint = document.createElement('p');
  hint.className = 'dice-hint';
  hint.style.textAlign = 'left';
  hint.textContent = (offer.isCounter ? 'Игрок ' : 'Предложение от ') + offer.fromName + ':';
  body.appendChild(hint);

  const split = document.createElement('div');
  split.className = 'trade-split-grid';
  const c1 = document.createElement('div');
  c1.className = 'trade-col-box';
  const t1 = document.createElement('div');
  t1.className = 'trade-col-title';
  t1.textContent = 'ВЫ ОТДАЁТЕ:';
  c1.appendChild(t1);
  fillTradeItemsReviewBox(c1, offer.wantItems, offer.wantVars);

  const c2 = document.createElement('div');
  c2.className = 'trade-col-box';
  const t2 = document.createElement('div');
  t2.className = 'trade-col-title';
  t2.textContent = 'ВЫ ПОЛУЧАЕТЕ:';
  c2.appendChild(t2);
  fillTradeItemsReviewBox(c2, offer.giveItems, offer.giveVars);
  split.append(c1, c2);
  body.appendChild(split);


  const acts = document.createElement('div');
  acts.className = 'trade-actions-bar';

  const bAcc = document.createElement('button');
  bAcc.type = 'button';
  bAcc.className = 'btn btn-primary';
  bAcc.textContent = '✓ ПРИНЯТЬ';
  bAcc.addEventListener('click', async () => {
    bAcc.disabled = true;
    await executeAtomicTradeSwap(offer);
    await removeTradeOfferEverywhere(myUid, offerKey);
    openTradesModal();
  });

  const bCnt = document.createElement('button');
  bCnt.type = 'button';
  bCnt.className = 'btn btn-luck';
  bCnt.textContent = '✏️ ИЗМЕНИТЬ';
  bCnt.addEventListener('click', async () => {
    await removeTradeOfferEverywhere(myUid, offerKey);
    openTradeComposer(offer.fromUid, null, offer);
  });

  const bDec = document.createElement('button');
  bDec.type = 'button';
  bDec.className = 'btn btn-secondary';
  bDec.textContent = '✕ ОТКЛОНИТЬ';
  bDec.addEventListener('click', async () => {
    await removeTradeOfferEverywhere(myUid, offerKey);
    showToast('Обмен отклонён');
    openTradesModal();
  });

  acts.append(bAcc, bCnt, bDec);
  body.appendChild(acts);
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

