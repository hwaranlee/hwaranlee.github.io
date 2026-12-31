{
  // 논문 목록: 먼저 저장된 사본(_data/publications.csv)을 보여주고, 구글 시트를 읽으면 그 내용으로 바꿉니다.
  const data = JSON.parse(document.getElementById('pub-data').textContent);
  const list = document.getElementById('pub-list');
  const legend = document.querySelector('.legend');
  const all = document.getElementById('all');
  const types = document.querySelector('.types');
  const none = document.getElementById('none');
  // 시트의 type 값과 메뉴에 표시할 이름. 목록에 없는 type도 시트에 있으면 자동으로 추가됩니다.
  const TYPES = { conference: 'Conference', journal: 'Journal', workshop: 'Workshop', preprint: 'Preprint', patent: 'Patent' };
  const NO_MENU = ['dissertation']; // 메뉴에는 없고 All에서만 보이는 종류

  // 태그: 시트에 적힌 태그가 topics.yml에 없으면 적은 이름 그대로 새 태그가 되고, 색은 자동으로 정합니다.
  const COLORS = ['#0f7fb5', '#a65b2a', '#6b8e23', '#b8478f', '#5c6bc0', '#00897b', '#c0692b', '#6d6d7a'];
  const extra = [];
  const slug = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-');
  const findTopic = raw => {
    const s = raw.toLowerCase();
    let t = data.topics.find(t => [t.key, t.name, t.short].some(n => n.toLowerCase() === s)) || extra.find(t => t.key === slug(raw));
    if (!t) {
      const name = raw[0].toUpperCase() + raw.slice(1);
      t = { key: slug(raw), name, short: name, color: COLORS[extra.length % COLORS.length] };
      extra.push(t);
    }
    return t;
  };
  const more = document.getElementById('more');
  let topic = '', type = '', since = 0, open = false;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const url = u => /^(https?:\/\/|\/)/.test(u) ? esc(u) : '';
  const a = (u, text) => url(u) ? `<a href="${url(u)}">${esc(text)}</a>` : esc(text);
  const LINK = /\[([^\]]+)\]\(([^)\s]*)\)/g;
  const withLinks = s => {
    let out = '', at = 0;
    for (const m of s.matchAll(LINK)) { out += esc(s.slice(at, m.index)) + a(m[2], m[1]); at = m.index + m[0].length; }
    return out + esc(s.slice(at));
  };

  const parseCsv = text => {
    const rows = [[]]; let cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
      else if (c === '"') quoted = true;
      else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
      else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
      else if (c !== '\r') cell += c;
    }
    rows.at(-1).push(cell);
    const head = rows.shift().map(h => h.trim().toLowerCase());
    if (!head.includes('title') || !head.includes('authors') || !head.includes('year')) throw new Error('columns not found');
    return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  };

  const clean = rows => rows.map(r => {
    const p = Object.fromEntries(['title', 'authors', 'venue', 'type', 'topics', 'link', 'links', 'award', 'note'].map(k => [k, String(r[k] ?? '').replace(/\s+/g, ' ').trim()]));
    p.year = Number(String(r.year ?? '').replace(/\D/g, ''));
    p.type = p.type.toLowerCase();
    if (p.type === 'report') p.type = 'preprint'; // report는 Preprint에 합칩니다.
    p.topics = [...new Set(p.topics.split(',').map(t => t.trim()).filter(Boolean).map(findTopic))];
    return p;
  }).filter(p => p.title && p.year);

  const author = raw => {
    const [, name, mark] = raw.trim().match(/^(.*?)\s*([*†]*)$/);
    const home = Object.hasOwn(data.people, name) ? data.people[name] : '';
    return (name === data.me ? `<b>${esc(name)}</b>` : a(home, name)) + mark;
  };
  const refs = p => {
    const out = [];
    if (url(p.link)) out.push(a(p.link, p.type === 'patent' ? 'Patent' : p.link.includes('arxiv.org') ? 'arXiv' : 'Paper'));
    for (const m of p.links.matchAll(LINK)) if (url(m[2])) out.push(a(m[2], m[1]));
    return out.length ? `<p class="refs">${out.join(' / ')}</p>` : '';
  };
  const paper = p => `<article class="pub" data-year="${p.year}" data-type="${esc(p.type)}" data-t="${p.topics.map(t => esc(t.key)).join(' ')}">
    <p class="tags">${p.topics.map(t => `<button type="button" data-f="${esc(t.key)}" title="${esc(t.name)}"><i style="background:${esc(t.color)}"></i>${esc(t.short)}</button>`).join('')}</p>
    <h4>${a(p.link, p.title)}</h4>
    <p class="au">${p.authors.split(',').filter(x => x.trim()).map(author).join(', ')}</p>
    <p class="venue"><i>${esc(p.venue)}</i>, ${p.year}${p.award ? `. <em>${esc(p.award)}</em>` : ''}</p>
    ${p.note ? `<p class="note">${withLinks(p.note)}</p>` : ''}${refs(p)}</article>`;
  const group = (name, items) => items.length ? `<div class="year"><h3>${name}</h3>${items.map(paper).join('')}</div>` : '';

  const inTopic = (p, t) => t === '' || p.dataset.t.split(' ').includes(t);
  const show = (nextTopic, nextType) => {
    topic = [...legend.children].some(b => b.dataset.f === nextTopic) ? nextTopic : '';
    type = nextType;
    let total = 0;
    const match = p => inTopic(p, topic) && (type === '' || p.dataset.type === type);
    const matches = [...list.querySelectorAll('.pub')].filter(match);
    const old = matches.filter(p => p.dataset.year < since);
    // 최근 논문이 하나도 없는 선택이면 이전 논문을 바로 보여줍니다.
    const showOld = open || old.length === matches.length;
    for (const y of list.querySelectorAll('.year')) {
      let n = 0;
      for (const p of y.querySelectorAll('.pub')) {
        p.hidden = !match(p) || (p.dataset.year < since && !showOld);
        if (!p.hidden) n++;
      }
      y.hidden = n === 0;
      total += n;
    }
    const ofType = [...list.querySelectorAll('.pub')].filter(p => type === '' || p.dataset.type === type);
    for (const b of legend.children) {
      b.setAttribute('aria-pressed', b.dataset.f === topic);
      b.querySelector('span').textContent = ofType.filter(p => inTopic(p, b.dataset.f)).length;
    }
    for (const b of types.children) b.setAttribute('aria-pressed', b.dataset.type === type);
    none.hidden = total > 0;
    all.hidden = !topic;
    more.hidden = old.length === 0 || old.length === matches.length;
    more.setAttribute('aria-expanded', open);
    more.textContent = open ? 'Hide earlier publications' : `Show ${old.length} earlier publication${old.length > 1 ? 's' : ''} (${since - 1} and before)`;
  };

  const render = rows => {
    const pubs = clean(rows);
    if (!pubs.length) throw new Error('no papers');
    const papers = pubs.filter(p => p.type !== 'patent');
    const years = [...new Set(papers.map(p => p.year))].sort((x, y) => y - x);
    since = Math.max(...papers.map(p => p.year)) - data.recentYears + 1;
    document.getElementById('pub-count').textContent = `(${papers.length})`;
    const shown = [...data.topics, ...extra].filter(t => pubs.some(p => p.topics.includes(t)));
    legend.innerHTML = shown.map(t => `<button type="button" data-f="${esc(t.key)}"><i style="background:${esc(t.color)}"></i><span></span>${esc(t.name)}</button>`).join('');
    list.innerHTML = years.map(y => group(y, papers.filter(p => p.year === y))).join('')
      + group('Patents', pubs.filter(p => p.type === 'patent').sort((x, y) => y.year - x.year));
    const used = new Set(pubs.map(p => p.type).filter(Boolean));
    const order = [...Object.keys(TYPES).filter(t => used.has(t)), ...[...used].filter(t => !Object.hasOwn(TYPES, t) && !NO_MENU.includes(t))];
    types.innerHTML = ['', ...order].map(t => `<button type="button" data-type="${esc(t)}">${t ? esc(Object.hasOwn(TYPES, t) ? TYPES[t] : t) : 'All'}</button>`).join('');
    show(topic, used.has(type) ? type : '');
  };

  document.addEventListener('click', e => {
    const byType = e.target.closest('.types button');
    if (byType) return show(topic, byType.dataset.type);
    const b = e.target.closest('[data-f]');
    if (!b) return;
    const inTags = b.closest('.tags');
    // 이미 고른 태그를 목록에서 다시 누르면 전체로 돌아갑니다.
    // 소개글의 주제를 누르면 종류 선택은 All로 돌아갑니다.
    show(b.closest('.legend') && b.dataset.f === topic ? '' : b.dataset.f, b.closest('#about') ? '' : type);
    if (inTags) document.getElementById('publications').scrollIntoView();
  });

  more.addEventListener('click', () => {
    open = !open;
    show(topic, type);
    if (!open) more.scrollIntoView({ block: 'center' });
  });

  render(data.papers);
  if (data.sheet) fetch(`https://docs.google.com/spreadsheets/d/${data.sheet}/gviz/tq?tqx=out:csv&headers=1&sheet=Publications`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(t => render(parseCsv(t)))
    .catch(e => console.warn('Google Sheet not loaded, showing the saved copy:', e.message));

  document.getElementById('theme').addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  });
}
