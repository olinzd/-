const NEWS_CATEGORIES = {
  major: { label: 'Крупное обновление', cls: 'news-cat-major' },
  minor: { label: 'Обновление', cls: 'news-cat-minor' },
  patch: { label: 'Хотфикс / Патч', cls: 'news-cat-patch' },
  teaser: { label: 'Тизер / Новость', cls: 'news-cat-teaser' }
};

const NEWS_POSTS = [
  {
    id: 'upd_1_4',
    pinned: true,
    category: 'major',
    version: 'v1.4',
    date: '27.12.2026',
    image: '', // Пример: 'pics/update-1-4.webp' (1200x675 px, формат 16:9)
    title: 'Социальный сезон, Ежедневные задания и 3D-камера',
    summary: 'Крупное обновление: 5 ежедневных заданий, система друзей по 6-значному ID, обмены и зум 3D-стола.',
    text: 'Мы обновили игру до версии 1.4! Теперь на ПК можно приближать и отдалять 3D-сцену колёсиком мыши, выполнять 5 ежедневных заданий с наградой по 250 $, добавлять друзей по 6-значному ID и обмениваться предметами.',
    changes: [
      'Добавлен зум 3D-сцены колёсиком мыши на ПК (от 2x приближения до 3x отдаления).',
      'Появились 5 ежедневных заданий с трекером под таблицей на ПК и наградой +250 $ за каждое.',
      'В Магазине добавлена система Удачи в кейсах и подготовка к сезону Батлпасса (150 уровней).',
      'Добавлен уникальный 6-значный ID игрока, список друзей, приглашения в лобби и двусторонний трейд.'
    ]
  },
  {
    id: 'patch_1_3_2',
    pinned: false,
    category: 'patch',
    version: 'v1.3.2',
    date: '21.12.2026',
    image: '',
    title: 'Исправление анимаций профилей и оптимизация',
    summary: 'Устранили перезапуск эффектов никнейма при клике по кубикам во время хода.',
    text: 'Технический хотфикс, исправляющий сброс CSS-анимаций эффектов вокруг ника в таблице очков и нижнем доке при взаимодействии с костями.',
    changes: [
      'Эффекты и статусы профилей в таблице больше не перезапускаются при каждом броске или холде.',
      'Улучшена проверка уникальности 4-значного кода при создании онлайн-комнаты.'
    ]
  },
  {
    id: 'teaser_bp',
    pinned: false,
    category: 'teaser',
    version: '',
    date: '15.12.2026',
    image: '',
    title: 'Тизер: Сезонный Батлпасс на 150 уровней',
    summary: 'Совсем скоро откроется первый сезон Батлпасса с двумя дорожками наград и зарядами Удачи!',
    text: 'Мы готовим запуск первого большого сезона Батлпасса на 150 уровней. Вас ждут бесплатная и бонусная дорожки, растущие денежные награды и заряды Удачи для кейсов.',
    changes: []
  }
];

let currentNewsFilter = 'all';

function openNewsDetailModal(post) {
  const modal = document.getElementById('modal-news-detail');
  const badgesEl = document.getElementById('news-modal-badges');
  const bodyEl = document.getElementById('news-modal-body');
  if (!modal || !badgesEl || !bodyEl || !post) return;

  const cat = NEWS_CATEGORIES[post.category] || NEWS_CATEGORIES.minor;
  badgesEl.innerHTML = '';

  if (post.pinned) {
    const pin = document.createElement('span');
    pin.className = 'news-pin-badge';
    pin.textContent = '📌 ЗАКРЕПЛЕНО';
    badgesEl.appendChild(pin);
  }

  const catPill = document.createElement('span');
  catPill.className = 'news-cat-pill ' + cat.cls;
  catPill.textContent = cat.label;
  badgesEl.appendChild(catPill);

  if (post.version) {
    const ver = document.createElement('span');
    ver.className = 'news-ver-tag';
    ver.textContent = post.version;
    badgesEl.appendChild(ver);
  }

  const dt = document.createElement('span');
  dt.className = 'news-date';
  dt.textContent = post.date;
  badgesEl.appendChild(dt);

  bodyEl.innerHTML = '';
  if (post.image) {
    const img = document.createElement('img');
    img.className = 'news-modal-cover';
    img.src = post.image;
    img.alt = post.title;
    img.onerror = () => img.remove();
    bodyEl.appendChild(img);
  }

  const h2 = document.createElement('h2');
  h2.className = 'news-modal-title';
  h2.textContent = post.title;
  bodyEl.appendChild(h2);

  if (post.text) {
    const p = document.createElement('p');
    p.className = 'news-modal-text';
    p.textContent = post.text;
    bodyEl.appendChild(p);
  }

  if (Array.isArray(post.changes) && post.changes.length > 0) {
    const ul = document.createElement('ul');
    ul.className = 'news-changes-list';
    post.changes.forEach(line => {
      const li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    });
    bodyEl.appendChild(ul);
  }

  modal.classList.add('active');
}

function renderNewsFeed(filterCat = currentNewsFilter) {
  currentNewsFilter = filterCat || 'all';
  const list = document.getElementById('news-feed-list');
  if (!list) return;

  document.querySelectorAll('.news-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.newsCat === currentNewsFilter);
  });

  const filtered = currentNewsFilter === 'all'
    ? [...NEWS_POSTS]
    : NEWS_POSTS.filter(p => p.category === currentNewsFilter);

  filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  list.innerHTML = '';
  filtered.forEach(post => {
    const cat = NEWS_CATEGORIES[post.category] || NEWS_CATEGORIES.minor;
    const card = document.createElement('article');
    card.className = 'news-card' + (post.pinned ? ' is-pinned' : '');
    card.addEventListener('click', () => openNewsDetailModal(post));

    if (post.image) {
      const img = document.createElement('img');
      img.className = 'news-card-cover';
      img.src = post.image;
      img.alt = post.title;
      img.loading = 'lazy';
      img.onerror = () => img.remove();
      card.appendChild(img);
    }

    const content = document.createElement('div');
    content.className = 'news-card-content';

    const top = document.createElement('div');
    top.className = 'news-card-top';

    if (post.pinned) {
      const pin = document.createElement('span');
      pin.className = 'news-pin-badge';
      pin.textContent = '📌 ЗАКРЕП';
      top.appendChild(pin);
    }

    const catPill = document.createElement('span');
    catPill.className = 'news-cat-pill ' + cat.cls;
    catPill.textContent = cat.label;
    top.appendChild(catPill);

    if (post.version) {
      const ver = document.createElement('span');
      ver.className = 'news-ver-tag';
      ver.textContent = post.version;
      top.appendChild(ver);
    }

    const dt = document.createElement('span');
    dt.className = 'news-date';
    dt.textContent = post.date;
    top.appendChild(dt);

    const title = document.createElement('h3');
    title.className = 'news-card-title';
    title.textContent = post.title;

    const summary = document.createElement('p');
    summary.className = 'news-card-summary';
    summary.textContent = post.summary;

    const more = document.createElement('span');
    more.className = 'news-read-more';
    more.textContent = 'Читать полностью →';

    content.append(top, title, summary, more);
    card.appendChild(content);
    list.appendChild(card);
  });
}

