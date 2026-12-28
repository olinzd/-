const NEWS_CATEGORIES = {
  major: { label: 'Крупное обновление', cls: 'news-cat-major' },
  minor: { label: 'Обновление', cls: 'news-cat-minor' },
  patch: { label: 'Хотфикс / Патч', cls: 'news-cat-patch' },
  teaser: { label: 'Тизер / Новость', cls: 'news-cat-teaser' }
};

let loadedNewsPosts = Array.of();
let currentNewsFilter = 'all';

function parseTxtNewsPost(rawText, fileId) {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const post = {
    id: fileId,
    pinned: false,
    category: 'minor',
    version: '',
    date: '',
    image: '',
    title: 'Без названия',
    summary: '',
    text: '',
    changes: Array.of()
  };

  let section = 'meta';
  const textLines = Array.of();

  lines.forEach(rawLine => {
    const line = rawLine.trim();
    if (!line && section === 'meta') return;

    if (line === '---ТЕКСТ---') { section = 'text'; return; }
    if (line === '---СПИСОК---') { section = 'changes'; return; }

    if (section === 'meta') {
      const idx = line.indexOf(':');
      if (idx === -1) return;
      const key = line.slice(0, idx).trim().toUpperCase();
      const val = line.slice(idx + 1).trim();
      if (key === 'ЗАКРЕП') post.pinned = (val.toLowerCase() === 'да' || val === '1' || val.toLowerCase() === 'true');
      else if (key === 'ТИП') post.category = NEWS_CATEGORIES[val] ? val : 'minor';
      else if (key === 'ВЕРСИЯ') post.version = val;
      else if (key === 'ДАТА') post.date = val;
      else if (key === 'КАРТИНКА') post.image = val;
      else if (key === 'ЗАГОЛОВОК') post.title = val;
      else if (key === 'КРАТКО') post.summary = val;
    } else if (section === 'text') {
      textLines.push(rawLine.trimEnd());
    } else if (section === 'changes') {
      if (line.startsWith('-') || line.startsWith('*') || line.startsWith('•')) {
        post.changes.push(line.slice(1).trim());
      } else if (line) {
        post.changes.push(line);
      }
    }
  });

  post.text = textLines.join('\n').trim();
  if (!post.summary && post.text) {
    post.summary = post.text.slice(0, 140) + (post.text.length > 140 ? '...' : '');
  }
  return post;
}

async function loadNewsFromFolder() {
  try {
    const idxRes = await fetch('news/index.txt?v=' + Date.now());
    if (!idxRes.ok) return;
    const idxText = await idxRes.text();
    const fileNames = idxText
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('#'));

    const fetched = Array.of();
    for (const fname of fileNames) {
      const cleanName = fname.endsWith('.txt') ? fname : (fname + '.txt');
      try {
        const res = await fetch('news/' + cleanName + '?v=' + Date.now());
        if (!res.ok) continue;
        const raw = await res.text();
        fetched.push(parseTxtNewsPost(raw, cleanName.replace(/\.txt$/i, '')));
      } catch (e) {}
    }

    if (fetched.length > 0) {
      loadedNewsPosts = fetched;
      renderNewsFeed(currentNewsFilter);
    }
  } catch (e) {}
}

function openNewsDetailModal(post) {
  const modal = document.getElementById('modal-news-detail');
  const badgesEl = document.getElementById('news-modal-badges');
  const bodyEl = document.getElementById('news-modal-body');
  if (!modal || !badgesEl || !bodyEl || !post) return;

  const cat = NEWS_CATEGORIES[post.category] || NEWS_CATEGORIES.minor;
  badgesEl.textContent = '';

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

  bodyEl.textContent = '';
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
      if (line.startsWith('[') && line.endsWith(']')) {
        li.className = 'news-change-cat';
        li.textContent = line.slice(1, -1).trim();
      } else {
        li.textContent = line;
      }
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

  if (loadedNewsPosts.length === 0) {
    loadNewsFromFolder();
  }

  document.querySelectorAll('.news-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.newsCat === currentNewsFilter);
  });

  const filtered = currentNewsFilter === 'all'
    ? Array.of(...loadedNewsPosts)
    : loadedNewsPosts.filter(p => p.category === currentNewsFilter);

  filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  list.textContent = '';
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

