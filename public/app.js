const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const staticMode = new URLSearchParams(location.search).has('static');
if (staticMode) document.body.classList.add('static');

const STATUS = {
  online: { label: 'В сети', cls: 'online', tone: 'good' },
  degraded: { label: 'Деградация', cls: 'degraded', tone: 'warn' },
  offline: { label: 'Офлайн', cls: 'offline', tone: 'bad' },
  free: { label: 'Свободен', cls: 'free', tone: 'blue' },
};

const ICONS = {
  overview: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="6" height="6" rx="1.5"/><rect x="11.5" y="2.5" width="6" height="6" rx="1.5"/><rect x="2.5" y="11.5" width="6" height="6" rx="1.5"/><rect x="11.5" y="11.5" width="6" height="6" rx="1.5"/></svg>',
  olt: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.5" width="15" height="5" rx="1.5"/><rect x="2.5" y="11.5" width="15" height="5" rx="1.5"/><path d="M5.5 6h.01M5.5 14h.01M8.5 6h3M8.5 14h3"/></svg>',
  ont: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="15" height="9" rx="2"/><path d="M6 8.5v3M9 8.5v3"/><circle cx="14" cy="10" r="1.4"/></svg>',
  ports: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V4.5h14V7"/><path d="M6.5 4.5v6M10 4.5v6M13.5 4.5v6"/><path d="M3.5 10.5h13v5h-13z"/></svg>',
  mac: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h12v7H4z"/><path d="M6.5 9h.01M9.2 9h.01M11.9 9h.01M14.6 9h.01M6.5 11.4h8"/></svg>',
  offline: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3.5 17 17"/><path d="M7.2 9.1a5.5 5.5 0 0 1 7.4.6"/><path d="M5 11.2a8.4 8.4 0 0 1 2.5-1.4"/><path d="M10 14.6h.01"/></svg>',
  duplicates: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="6.5" width="10" height="10" rx="2"/><path d="M13.5 6.5v-1a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1"/></svg>',
  stats: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17V9M8 17V4M13 17v-6M18 17V7"/></svg>',
  search: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8.8" cy="8.8" r="5.3"/><path d="m13 13 4 4"/></svg>',
  close: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m5 5 10 10M15 5 5 15"/></svg>',
  refresh: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10a6 6 0 1 1-1.8-4.3"/><path d="M16 3.5V7h-3.5"/></svg>',
};

const VIEW_TITLES = {
  overview: 'Обзор',
  olts: 'OLT',
  onts: 'ONT',
  ports: 'PON-порты',
  mac: 'MAC-поиск',
  offline: 'Офлайн-карта',
  duplicates: 'Дубли SN',
  stats: 'Статистика',
};

const state = {
  overview: null,
  latestOverview: null,
  filters: {
    onts: { q: '', olt: '', district: '', status: '', vendor: '', sort: 'status', page: 1 },
    ports: { olt: '', district: '', status: '' },
  },
  searchToken: 0,
  macToken: 0,
  routeToken: 0,
  drawer: null,
  loadedAt: null,
};

boot();

async function boot() {
  paintIcons();
  bindGlobal();
  await loadOverview();
  route();
  if (!staticMode) connectStream();
}

function paintIcons(root = document) {
  $$('[data-icon]', root).forEach((node) => {
    const icon = ICONS[node.dataset.icon];
    if (icon) node.innerHTML = icon;
  });
}

function bindGlobal() {
  window.addEventListener('hashchange', route);

  $('#globalSearch').addEventListener('input', (event) => scheduleSearch(event.target.value));
  $('#globalSearch').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const q = event.target.value.trim();
      $('#searchPop').hidden = true;
      if (!q) return;
      state.filters.onts = { ...state.filters.onts, q, page: 1 };
      if (location.hash === '#/onts') renderOnts();
      else location.hash = '#/onts';
    }
    if (event.key === 'Escape') $('#searchPop').hidden = true;
  });

  document.addEventListener('click', (event) => {
    if (!$('#searchBox').contains(event.target)) $('#searchPop').hidden = true;
  });

  $('#searchPop').addEventListener('click', (event) => {
    const item = event.target.closest('[data-kind][data-id]');
    if (!item) return;
    event.preventDefault();
    $('#searchPop').hidden = true;
    $('#globalSearch').value = '';
    if (item.dataset.kind === 'ont') openOnt(item.dataset.id);
    if (item.dataset.kind === 'olt') openOlt(item.dataset.id);
    if (item.dataset.kind === 'port') openPort(item.dataset.id);
  });

  $('#view').addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-ont]');
    if (row) return openOnt(row.dataset.ont);
    const card = event.target.closest('[data-olt]');
    if (card) return openOlt(card.dataset.olt);
    const port = event.target.closest('[data-port]');
    if (port) return openPort(port.dataset.port);
    const ont = event.target.closest('[data-ont]');
    if (ont) return openOnt(ont.dataset.ont);
  });

  $('#view').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const row = event.target.closest('tr[data-ont]');
    if (row) {
      event.preventDefault();
      openOnt(row.dataset.ont);
    }
  });

  $('#drawer').addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) return closeDrawer();
    const ont = event.target.closest('[data-ont]');
    if (ont) return openOnt(ont.dataset.ont);
    const port = event.target.closest('[data-port]');
    if (port) return openPort(port.dataset.port);
    const olt = event.target.closest('[data-olt]');
    if (olt) return openOlt(olt.dataset.olt);
  });

  $('#drawerBackdrop').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!$('#searchPop').hidden) $('#searchPop').hidden = true;
      else closeDrawer();
    }
  });
}

/* ---------------- data ---------------- */

async function api(path) {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadOverview() {
  try {
    const data = await api('/api/overview');
    state.overview = data;
    state.latestOverview = data;
    state.loadedAt = data.generatedAt;
    setLive(true, staticMode ? 'static' : 'live');
    updateMeta();
    return data;
  } catch {
    setLive(false, 'нет связи');
    toast('Не удалось загрузить сводку', true);
    return null;
  }
}

function connectStream() {
  const stream = new EventSource('/api/stream');
  stream.onopen = () => setLive(true, 'live');
  stream.onerror = () => setLive(false, 'reconnect…');
  stream.addEventListener('overview', (event) => {
    try {
      const data = JSON.parse(event.data);
      state.latestOverview = data;
      state.loadedAt = data.generatedAt;
      setLive(true, 'live');
      updateMeta();
    } catch {
      /* ignore malformed frame */
    }
  });
}

function setLive(ok, text) {
  $('#livePill').classList.toggle('error', !ok);
  $('#liveText').textContent = text;
}

function updateMeta() {
  if (!state.overview) return;
  const kpi = state.overview.kpi;
  const side = $('.side-card p');
  if (side) side.textContent = `${kpi.olts} OLT · ${kpi.ports} PON · ${kpi.onts} ONT`;
}

/* ---------------- routing ---------------- */

function currentRoute() {
  const raw = (location.hash || '#/overview').replace(/^#\/?/, '');
  const [view] = raw.split('/');
  return VIEW_TITLES[view] ? view : 'overview';
}

function currentView() {
  return currentRoute();
}

function route() {
  const view = currentRoute();
  const token = ++state.routeToken;
  $$('#nav a').forEach((link) => {
    const active = link.dataset.view === view;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  $('#viewTitle').textContent = VIEW_TITLES[view];
  document.title = `${VIEW_TITLES[view]} · PON-OPS`;
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (!state.overview) {
    $('#view').innerHTML = '<div class="loading">загрузка данных</div>';
    return;
  }

  if (view === 'overview') return renderOverview(state.overview);
  if (view === 'olts') return renderOlts(token);
  if (view === 'onts') return renderOnts(token);
  if (view === 'ports') return renderPorts(token);
  if (view === 'mac') return renderMac(token);
  if (view === 'offline') return renderOffline(token);
  if (view === 'duplicates') return renderDuplicates(token);
  return renderStats(token);
}

function setView(html) {
  const view = $('#view');
  view.classList.remove('reveal');
  view.innerHTML = html;
  void view.offsetWidth;
  view.classList.add('reveal');
  paintIcons(view);
}

function loading() {
  setView('<div class="loading">загрузка данных</div>');
}

function fail(error) {
  setView(`<div class="empty"><b>Не удалось загрузить раздел</b><span>${esc(error.message || error)}</span></div>`);
}

/* ---------------- overview ---------------- */

function renderOverview(data) {
  const kpi = data.kpi;
  const statuses = data.statuses;
  const onlinePct = share(kpi.online, kpi.onts);
  const degradedPct = share(kpi.degraded, kpi.onts);
  const offlinePct = share(kpi.offline, kpi.onts);
  const donut = `conic-gradient(var(--mint) 0 ${onlinePct}%, var(--amber) ${onlinePct}% ${onlinePct + degradedPct}%, var(--bad) ${onlinePct + degradedPct}% 100%)`;

  const kpis = [
    { label: 'OLT', value: kpi.olts, sub: `${kpi.districts} районов`, tone: 'blue' },
    { label: 'PON-порты', value: kpi.ports, sub: `${kpi.busyPorts} занято · ${kpi.freePorts} свободно`, tone: '' },
    { label: 'ONT', value: kpi.onts, sub: 'в инвентаре', tone: '' },
    { label: 'В сети', value: kpi.online, sub: `${onlinePct}% парка`, tone: 'good' },
    { label: 'Деградация', value: kpi.degraded, sub: `${degradedPct}% требуют осмотра`, tone: 'warn' },
    { label: 'Офлайн', value: kpi.offline, sub: `${offlinePct}% недоступны`, tone: 'bad' },
    { label: 'Средний Rx', value: dbmValue(kpi.avgRx), sub: 'dBm по парку', tone: kpi.avgRx <= -25 ? 'warn' : 'good' },
    { label: 'Дубли SN', value: kpi.duplicates, sub: `${data.duplicateSummary.records} записей`, tone: kpi.duplicates ? 'warn' : 'good' },
  ];

  const districts = data.districts.map((district) => `
    <div class="district-row">
      <span class="district-name">${esc(district.name)}</span>
      <span class="district-bar"><span class="bar ${toneBar(district.healthPct)}"><i style="width:${district.healthPct}%"></i></span></span>
      <span class="district-counts"><span>${district.onts} ONT</span><span>Rx <b>${dbm(district.avgRx)}</b></span></span>
    </div>
  `).join('');

  const oltBars = data.olts.map((olt) => `
    <div class="district-row">
      <span class="district-name">${esc(olt.name)}</span>
      <span class="district-bar"><span class="bar ${toneBar(olt.healthPct)}"><i style="width:${olt.healthPct}%"></i></span></span>
      <span class="district-counts"><span>${olt.ontCount} ONT</span><span>${olt.offline ? `${olt.offline} off` : 'ok'}</span></span>
    </div>
  `).join('');

  const problems = data.problems.length
    ? data.problems.map((ont) => `
      <tr data-ont="${esc(ont.id)}" tabindex="0">
        <td><span class="sn">${esc(ont.sn)}</span><span class="cell-sub">${esc(ont.address)}</span></td>
        <td>${esc(ont.oltName)}<span class="cell-sub">${esc(ont.portLabel)}</span></td>
        <td>${statusBadge(ont.status)}</td>
        <td class="num"><span class="${rxClass(ont.rx)}">${dbm(ont.rx)}</span></td>
        <td><span class="badge badge-${ont.severity === 'critical' ? 'offline' : 'degraded'}"><i></i>${esc(ont.reasonText || ont.severity)}</span></td>
      </tr>
    `).join('')
    : '<tr><td colspan="5"><div class="empty"><b>Проблем нет</b><span>Парк в норме.</span></div></td></tr>';

  const events = data.events.map((event) => `
    <div class="event">
      <span class="event-dot ${event.severity}"></span>
      <div class="event-body">
        <div class="event-title">${esc(event.title)}</div>
        <div class="event-meta">${relTime(event.at)} · ${esc(event.detail)}</div>
      </div>
    </div>
  `).join('');

  setView(`
    <section class="page-head">
      <div>
        <div class="eyebrow">сводка · демо-контур</div>
        <h1>Операторская панель PON</h1>
        <p>Только чтение: телеметрия OLT, состояние ONT, оптика и аварийные линии на синтетической сети. Запись, регистрация и биллинг отключены.</p>
      </div>
      <div class="head-actions">
        <span class="pill pill-mint"><i></i>read-only</span>
        <span class="pill">${clock(data.generatedAt)}</span>
      </div>
    </section>

    <section class="kpi-grid">
      ${kpis.map((card) => `
        <article class="kpi ${card.tone}">
          <b>${card.value}</b>
          <small>${card.label}</small>
          <div class="sub">${card.sub}</div>
        </article>
      `).join('')}
    </section>

    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <div><h2>Состояние парка</h2><p>${kpi.onts} ONT · health ${kpi.healthPct}%</p></div>
          <a class="panel-link" href="#/stats">статистика</a>
        </div>
        <div class="donut-wrap">
          <div class="donut" style="background:${donut}">
            <div class="donut-center"><b>${kpi.healthPct}%</b><small>health</small></div>
          </div>
          <div class="legend">
            ${statuses.map((item) => `
              <div class="legend-row">
                <span class="legend-key"><span class="dot" style="color:${item.color}"></span>${esc(item.label)}</span>
                <span class="legend-val">${item.count}<small>${item.pct}%</small></span>
              </div>
            `).join('')}
            <div class="legend-row">
              <span class="legend-key"><span class="dot" style="color:var(--blue)"></span>Свободные порты</span>
              <span class="legend-val">${kpi.freePorts}</span>
            </div>
            <div class="legend-row">
              <span class="legend-key">Средний / худший Rx</span>
              <span class="legend-val">${dbm(kpi.avgRx)}<small>${dbm(kpi.worstRx)}</small></span>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Районы</h2><p>health по абонентским линиям</p></div>
          <span class="pill">${data.districts.length}</span>
        </div>
        ${districts || '<div class="empty">Нет данных по районам.</div>'}
      </section>
    </div>

    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <div><h2>OLT</h2><p>${data.olts.length} шасси · ${kpi.busyPorts} занятых PON</p></div>
          <a class="panel-link" href="#/olts">все OLT</a>
        </div>
        ${oltBars}
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Последние события</h2><p>журнал демо-контура</p></div>
          <span class="pill">${data.events.length}</span>
        </div>
        <div class="events">${events || '<div class="empty">Событий нет.</div>'}</div>
      </section>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2>Проблемные ONT</h2><p>офлайн, деградация и кривой Rx</p></div>
        <a class="panel-link" href="#/onts">все ONT</a>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ONT / адрес</th><th>OLT / порт</th><th>Статус</th><th>Rx</th><th>Причина</th></tr></thead>
          <tbody>${problems}</tbody>
        </table>
      </div>
    </section>
  `);
}

/* ---------------- OLT ---------------- */

async function renderOlts(token) {
  loading();
  try {
    const data = await api('/api/olts');
    if (token !== state.routeToken) return;
    setView(`
      <section class="page-head">
        <div>
          <div class="eyebrow">инвентарь · ${data.total} шасси</div>
          <h1>OLT</h1>
          <p>Терминалы Huawei, ZTE, BDCOM и Alcatel. Карточка показывает занятость PON, состояние ONT и оптический health. Всё только чтение.</p>
        </div>
        <div class="head-actions">
          <span class="pill pill-blue"><i></i>${data.items.filter((olt) => olt.technology === 'GPON').length} GPON</span>
          <span class="pill"><i></i>${data.items.filter((olt) => olt.technology === 'EPON').length} EPON</span>
        </div>
      </section>
      <section class="olt-grid">
        ${data.items.map(oltCard).join('')}
      </section>
    `);
  } catch (error) {
    if (token === state.routeToken) fail(error);
  }
}

function oltCard(olt) {
  const status = STATUS[olt.status] || STATUS.online;
  return `
    <article class="olt-card" data-olt="${esc(olt.id)}" tabindex="0" role="button" aria-label="Открыть ${esc(olt.name)}">
      <div class="olt-top">
        <div>
          <div class="olt-name">${esc(olt.name)}</div>
          <div class="olt-model">${esc(olt.model)} · ${esc(olt.technology)}</div>
        </div>
        ${statusBadge(olt.status)}
      </div>
      <div class="olt-meta">
        <span>${esc(olt.district)}</span><span>·</span><span>${esc(olt.ip)}</span><span>·</span><span>${olt.portCount} PON</span>
      </div>
      <div class="olt-stats">
        <div class="olt-stat"><b>${olt.ontCount}</b><small>ONT</small></div>
        <div class="olt-stat"><b>${olt.busyPorts}</b><small>занято</small></div>
        <div class="olt-stat"><b class="${olt.offline ? 'bad-text' : ''}">${olt.offline}</b><small>офлайн</small></div>
      </div>
      <div class="olt-health">
        <div class="olt-health-top"><span>health</span><b>${olt.healthPct}%</b></div>
        <span class="bar ${toneBar(olt.healthPct)}"><i style="width:${olt.healthPct}%"></i></span>
      </div>
      <div class="olt-meta" style="margin-top:10px">
        <span>Rx ${dbm(olt.avgRx)}</span><span>·</span><span>worst ${dbm(olt.worstRx)}</span><span>·</span><span>${olt.uptimeDays} дн uptime</span>
      </div>
    </article>
  `;
}

/* ---------------- ONT list ---------------- */

async function renderOnts(token) {
  loading();
  const filters = state.filters.onts;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value != null) params.set(key, value);
  }
  try {
    const data = await api(`/api/onts?${params.toString()}`);
    if (token !== state.routeToken) return;

    const rows = data.items.length
      ? data.items.map((ont) => `
        <tr data-ont="${esc(ont.id)}" tabindex="0">
          <td>
            <span class="sn">${esc(ont.sn)}</span>
            <span class="cell-sub">${esc(ont.address)}</span>
          </td>
          <td>${esc(ont.oltName)}<span class="cell-sub">${esc(ont.portLabel)} · ${esc(ont.district)}</span></td>
          <td>${statusBadge(ont.status)}<span class="cell-sub">${esc(ont.reasonText || (ont.status === 'online' ? 'норма' : '—'))}</span></td>
          <td class="num"><span class="${rxClass(ont.rx)}">${dbm(ont.rx)}</span></td>
          <td class="num">${dbm(ont.tx)}</td>
          <td>
            <div class="budget-inline">
              <span class="bar slim ${marginBar(ont.margin)}"><i style="width:${marginWidth(ont.margin)}%"></i></span>
              <b>${formatSigned(ont.margin)}</b>
            </div>
          </td>
          <td class="dim">${relTime(ont.lastSeen)}</td>
        </tr>
      `).join('')
      : `<tr><td colspan="7"><div class="empty"><b>Ничего не найдено</b><span>Измените фильтры или поисковый запрос.</span></div></td></tr>`;

    setView(`
      <section class="page-head">
        <div>
          <div class="eyebrow">инвентарь · ${data.total} ONT</div>
          <h1>ONT</h1>
          <p>Абонентские терминалы с оптикой, причинами аварий и последним ответом. Откройте строку, чтобы увидеть карточку, историю Rx и события.</p>
        </div>
        <div class="head-actions">
          <span class="pill pill-mint"><i></i>${state.overview.kpi.online} в сети</span>
          <span class="pill pill-bad"><i></i>${state.overview.kpi.offline} офлайн</span>
        </div>
      </section>

      <div class="toolbar">
        <div class="field search-field">
          <label for="ontQ">Поиск</label>
          <input class="input" id="ontQ" type="search" placeholder="SN, адрес, MAC, модель…" value="${esc(filters.q)}" autocomplete="off">
        </div>
        <div class="field">
          <label for="ontOlt">OLT</label>
          <select class="select" id="ontOlt">${selectOptions(state.overview.olts.map((olt) => [olt.id, olt.name]), filters.olt, 'Все OLT')}</select>
        </div>
        <div class="field">
          <label for="ontDistrict">Район</label>
          <select class="select" id="ontDistrict">${selectOptions(state.overview.districts.map((district) => [district.name, district.name]), filters.district, 'Все районы')}</select>
        </div>
        <div class="field">
          <label for="ontStatus">Статус</label>
          <select class="select" id="ontStatus">${selectOptions([['online', 'В сети'], ['degraded', 'Деградация'], ['offline', 'Офлайн']], filters.status, 'Любой статус')}</select>
        </div>
        <div class="field">
          <label for="ontVendor">Вендор</label>
          <select class="select" id="ontVendor">${selectOptions(state.overview.vendors.map((vendor) => [vendor.vendor, vendor.vendorName]), filters.vendor, 'Все вендоры')}</select>
        </div>
        <div class="field">
          <label for="ontSort">Сортировка</label>
          <select class="select" id="ontSort">${selectOptions([
            ['status', 'По статусу'],
            ['rx', 'Худший Rx'],
            ['rx-desc', 'Лучший Rx'],
            ['lastSeen', 'Последний ответ'],
            ['address', 'Адрес'],
            ['sn', 'SN'],
          ], filters.sort, null)}</select>
        </div>
      </div>

      <section class="panel">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ONT / адрес</th><th>OLT / порт</th><th>Статус</th><th>Rx</th><th>Tx</th><th>Запас</th><th>Последний ответ</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="pager">
          <span>${data.total} ONT · страница ${data.page} из ${data.pages}</span>
          <div class="pager-btns">
            <button class="btn" type="button" data-page="${Math.max(1, data.page - 1)}" ${data.page <= 1 ? 'disabled' : ''}>← Назад</button>
            <button class="btn" type="button" data-page="${Math.min(data.pages, data.page + 1)}" ${data.page >= data.pages ? 'disabled' : ''}>Вперёд →</button>
          </div>
        </div>
      </section>
    `);
    bindOntFilters();
  } catch (error) {
    if (token === state.routeToken) fail(error);
  }
}

function bindOntFilters() {
  const filters = state.filters.onts;
  const map = {
    ontQ: 'q',
    ontOlt: 'olt',
    ontDistrict: 'district',
    ontStatus: 'status',
    ontVendor: 'vendor',
    ontSort: 'sort',
  };
  Object.entries(map).forEach(([id, key]) => {
    const node = document.getElementById(id);
    if (!node) return;
    const apply = () => {
      filters[key] = node.value;
      filters.page = 1;
      renderOnts(state.routeToken);
    };
    if (node.tagName === 'INPUT') {
      let timer = null;
      node.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(apply, 220);
      });
    } else {
      node.addEventListener('change', apply);
    }
  });
  $$('.pager-btns [data-page]').forEach((button) => {
    button.addEventListener('click', () => {
      filters.page = Number(button.dataset.page);
      renderOnts(state.routeToken);
    });
  });
}

/* ---------------- ports ---------------- */

async function renderPorts(token) {
  loading();
  const filters = state.filters.ports;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  try {
    const data = await api(`/api/ports?${params.toString()}`);
    if (token !== state.routeToken) return;
    const byOlt = new Map();
    for (const port of data.items) {
      if (!byOlt.has(port.oltId)) byOlt.set(port.oltId, []);
      byOlt.get(port.oltId).push(port);
    }
    const groups = state.overview.olts
      .filter((olt) => byOlt.has(olt.id))
      .map((olt) => {
        const portsInOlt = byOlt.get(olt.id);
        return `
          <div class="port-group">
            <div class="port-group-head">
              <h2>${esc(olt.name)} <span class="dim">· ${esc(olt.model)} · ${esc(olt.district)}</span></h2>
              <span>${portsInOlt.length} PON · ${portsInOlt.reduce((sum, port) => sum + port.ontCount, 0)} ONT</span>
            </div>
            <div class="port-grid">${portsInOlt.map(portCard).join('')}</div>
          </div>
        `;
      }).join('');

    setView(`
      <section class="page-head">
        <div>
          <div class="eyebrow">топология · ${data.total} PON</div>
          <h1>PON-порты</h1>
          <p>Занятость сплиттеров, распределение ONT по статусам и средняя оптика. Свободные порты отмечены отдельно.</p>
        </div>
        <div class="head-actions">
          <span class="pill">${state.overview.ports.busy} занято</span>
          <span class="pill pill-blue"><i></i>${state.overview.ports.free} свободно</span>
        </div>
      </section>

      <div class="toolbar">
        <div class="field">
          <label for="portOlt">OLT</label>
          <select class="select" id="portOlt">${selectOptions(state.overview.olts.map((olt) => [olt.id, olt.name]), filters.olt, 'Все OLT')}</select>
        </div>
        <div class="field">
          <label for="portDistrict">Район</label>
          <select class="select" id="portDistrict">${selectOptions(state.overview.districts.map((district) => [district.name, district.name]), filters.district, 'Все районы')}</select>
        </div>
        <div class="field">
          <label for="portStatus">Статус</label>
          <select class="select" id="portStatus">${selectOptions([['online', 'В сети'], ['degraded', 'Деградация'], ['offline', 'Офлайн'], ['free', 'Свободен']], filters.status, 'Любой статус')}</select>
        </div>
      </div>

      ${groups || '<div class="panel"><div class="empty"><b>Портов не найдено</b><span>Сбросьте фильтры.</span></div></div>'}
    `);

    ['portOlt', 'portDistrict', 'portStatus'].forEach((id) => {
      document.getElementById(id).addEventListener('change', (event) => {
        state.filters.ports[id.replace('port', '').toLowerCase()] = event.target.value;
        renderPorts(state.routeToken);
      });
    });
  } catch (error) {
    if (token === state.routeToken) fail(error);
  }
}

function portCard(port) {
  const total = Math.max(1, port.ontCount);
  return `
    <div class="port-card" data-port="${esc(port.id)}" tabindex="0" role="button" aria-label="Открыть порт ${esc(port.label)}">
      <div class="port-top">
        <span class="port-label">${esc(port.label)}</span>
        ${statusBadge(port.status)}
      </div>
      <div class="port-meta"><span>${esc(port.district)}</span><span>${port.ontCount} ONT</span></div>
      <div class="port-bar">
        <i class="on" style="width:${(port.online / total) * 100}%"></i>
        <i class="deg" style="width:${(port.degraded / total) * 100}%"></i>
        <i class="off" style="width:${(port.offline / total) * 100}%"></i>
        <i class="free" style="width:${port.free ? 100 : 0}%"></i>
      </div>
      <div class="port-meta">
        <span>Rx ${dbm(port.avgRx)}</span>
        <span class="${port.worstRx <= -27 ? 'bad-text' : ''}">worst ${dbm(port.worstRx)}</span>
      </div>
    </div>
  `;
}

/* ---------------- MAC ---------------- */

async function renderMac(token) {
  const initial = state.filters.macQ || '';
  setView(`
    <section class="page-head">
      <div>
        <div class="eyebrow">поиск · MAC</div>
        <h1>MAC-поиск</h1>
        <p>Поиск ONT по MAC-адресу: клиентский интерфейс, OLT, порт и абонентский адрес. Можно вводить часть адреса без разделителей.</p>
      </div>
      <div class="head-actions"><span class="pill pill-mint"><i></i>read-only</span></div>
    </section>

    <section class="panel">
      <div class="field search-field">
        <label for="macInput">MAC-адрес или его часть</label>
        <input class="input" id="macInput" type="search" placeholder="02:1A:… или 021A" value="${esc(initial)}" autocomplete="off" spellcheck="false">
      </div>
      <div id="macResult" style="margin-top:16px">
        <div class="readonly-note"><b>Демо-данные.</b> Поиск идёт только по синтетическому инвентарю. Реальные MAC-таблицы OLT не опрашиваются.</div>
      </div>
    </section>
  `);

  const input = $('#macInput');
  const run = async () => {
    const q = input.value.trim();
    state.filters.macQ = q;
    const request = ++state.macToken;
    if (q.replace(/[^0-9a-f]/gi, '').length < 4) {
      $('#macResult').innerHTML = '<div class="readonly-note"><b>Демо-данные.</b> Введите минимум 4 hex-символа MAC-адреса.</div>';
      return;
    }
    try {
      const data = await api(`/api/mac?q=${encodeURIComponent(q)}`);
      if (request !== state.macToken || token !== state.routeToken) return;
      if (!data.items.length) {
        $('#macResult').innerHTML = `<div class="empty"><b>MAC не найден</b><span>Запрос: ${esc(q)}</span></div>`;
        return;
      }
      $('#macResult').innerHTML = `
        <div class="panel-head"><div><h2>Найдено ${data.items.length}</h2><p>запрос «${esc(q)}»</p></div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>MAC</th><th>ONT</th><th>OLT / порт</th><th>Район</th><th>Статус</th><th>Rx</th></tr></thead>
            <tbody>
              ${data.items.map((ont) => `
                <tr data-ont="${esc(ont.id)}" tabindex="0">
                  <td><span class="sn">${esc(ont.mac)}</span></td>
                  <td><span class="sn">${esc(ont.sn)}</span><span class="cell-sub">${esc(ont.address)}</span></td>
                  <td>${esc(ont.oltName)}<span class="cell-sub">${esc(ont.portLabel)}</span></td>
                  <td>${esc(ont.district)}</td>
                  <td>${statusBadge(ont.status)}</td>
                  <td class="num"><span class="${rxClass(ont.rx)}">${dbm(ont.rx)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (error) {
      if (request === state.macToken) $('#macResult').innerHTML = `<div class="empty"><b>Ошибка поиска</b><span>${esc(error.message)}</span></div>`;
    }
  };
  input.addEventListener('input', debounce(run, 260));
  input.focus();
  if (initial) run();
}

/* ---------------- offline ---------------- */

async function renderOffline(token) {
  loading();
  try {
    const data = await api('/api/offline');
    if (token !== state.routeToken) return;
    const districts = data.districts.map((district) => `
      <section class="panel district-panel">
        <div class="panel-head">
          <div><h2>${esc(district.name)}</h2><p>${district.ports.length} портов · ${district.offline} офлайн ONT</p></div>
          <span class="pill pill-bad"><i></i>${district.offline}</span>
        </div>
        <div class="offline-ports">
          ${district.ports.map((port) => `
            <div class="offline-port">
              <button class="offline-port-head" type="button" data-port="${esc(port.id)}">
                <span><b>${esc(port.oltName)}</b> · ${esc(port.label)}</span>
                <span class="dim">${esc(port.district)} · ${port.ontCount} ONT</span>
                <span class="offline-reasons">${port.reasons.map((reason) => `<span class="badge badge-offline"><i></i>${esc(reason.text)}</span>`).join('')}</span>
              </button>
              <div class="ont-chips">
                ${port.onts.map((ont) => `
                  <button class="chip" type="button" data-ont="${esc(ont.id)}" title="${esc(ont.reasonText)} · ${esc(ont.address)}">
                    <b>${esc(ont.sn)}</b><span>${dbm(ont.rx)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `).join('');

    setView(`
      <section class="page-head">
        <div>
          <div class="eyebrow">аварии · ${data.totalOffline} офлайн ONT</div>
          <h1>Офлайн-карта</h1>
          <p>Офлайн-линии, сгруппированные по районам и PON-портам. Причины и последняя оптика помогают быстро найти обрыв, LOS или отключение питания.</p>
        </div>
        <div class="head-actions">
          <span class="pill pill-bad"><i></i>${data.totalOffline} офлайн</span>
          <span class="pill pill-amber"><i></i>${data.affectedPorts} портов</span>
        </div>
      </section>
      ${districts || '<section class="panel"><div class="empty"><b>Офлайн-линий нет</b><span>Все ONT отвечают.</span></div></section>'}
    `);
  } catch (error) {
    if (token === state.routeToken) fail(error);
  }
}

/* ---------------- duplicates ---------------- */

async function renderDuplicates(token) {
  loading();
  try {
    const data = await api('/api/duplicates');
    if (token !== state.routeToken) return;
    setView(`
      <section class="page-head">
        <div>
          <div class="eyebrow">аудит · ${data.totalGroups} групп</div>
          <h1>Дубли SN</h1>
          <p>Один серийный номер на нескольких позициях инвентаря. В демо таких групп ${data.totalGroups}, записей — ${data.totalRecords}. Регистрация и удаление недоступны: только просмотр.</p>
        </div>
        <div class="head-actions">
          <span class="pill pill-amber"><i></i>${data.totalRecords} записей</span>
        </div>
      </section>
      <div class="dup-grid">
        ${data.groups.map((group) => `
          <section class="panel dup-card">
            <div class="panel-head">
              <div><h2 class="sn">${esc(group.sn)}</h2><p>${group.count} записи с одинаковым SN</p></div>
              <span class="pill pill-amber"><i></i>${group.count}</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>OLT / порт</th><th>Район</th><th>Статус</th><th>Адрес</th></tr></thead>
                <tbody>
                  ${group.onts.map((ont) => `
                    <tr data-ont="${esc(ont.id)}" tabindex="0">
                      <td>${esc(ont.oltName)}<span class="cell-sub">${esc(ont.portLabel)} · ONU ${ont.onuIndex}</span></td>
                      <td>${esc(ont.district)}</td>
                      <td>${statusBadge(ont.status)}</td>
                      <td class="cell-address">${esc(ont.address)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        `).join('') || '<section class="panel"><div class="empty"><b>Дублей нет</b><span>Серийные номера уникальны.</span></div></section>'}
      </div>
    `);
  } catch (error) {
    if (token === state.routeToken) fail(error);
  }
}

/* ---------------- stats ---------------- */

async function renderStats(token) {
  loading();
  try {
    const data = await api('/api/stats');
    if (token !== state.routeToken) return;
    const maxReason = Math.max(1, ...data.reasons.map((reason) => reason.count));
    const maxBin = Math.max(1, ...data.rxBins.map((bin) => bin.count));

    setView(`
      <section class="page-head">
        <div>
          <div class="eyebrow">аналитика · демо</div>
          <h1>Статистика</h1>
          <p>Срез по вендорам, причинам аварий, оптическим уровням и районам. Числа детерминированы и не меняются между перезапусками.</p>
        </div>
        <div class="head-actions">
          <span class="pill">${data.totals.online + data.totals.degraded + data.totals.offline} ONT</span>
          <span class="pill pill-mint"><i></i>health ${state.overview.kpi.healthPct}%</span>
        </div>
      </section>

      <div class="kpi-grid">
        <article class="kpi"><b>${data.ports.total}</b><small>PON-портов</small><div class="sub">${data.ports.busy} занято · ${data.ports.free} свободно</div></article>
        <article class="kpi good"><b>${data.ports.online}</b><small>портов в норме</small><div class="sub">без аварий</div></article>
        <article class="kpi warn"><b>${data.ports.degraded}</b><small>деградация</small><div class="sub">есть проблемные ONT</div></article>
        <article class="kpi bad"><b>${data.ports.offline}</b><small>портов офлайн</small><div class="sub">≥ 50% ONT недоступны</div></article>
      </div>

      <div class="grid-2">
        <section class="panel">
          <div class="panel-head"><div><h2>Вендоры</h2><p>OLT, порты и ONT по производителям</p></div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Вендор</th><th>Технология</th><th>OLT</th><th>Порты</th><th>ONT</th><th>Онлайн</th></tr></thead>
              <tbody>
                ${data.vendors.map((vendor) => `
                  <tr>
                    <td>${esc(vendor.vendorName)}</td>
                    <td><span class="badge ${vendor.technology === 'EPON' ? 'badge-free' : 'badge-online'}"><i></i>${esc(vendor.technology)}</span></td>
                    <td class="num">${vendor.olts}</td>
                    <td class="num">${vendor.ports}</td>
                    <td class="num">${vendor.onts}</td>
                    <td class="num"><span class="ok-text">${vendor.online}</span> <span class="dim">/ ${vendor.onts}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><div><h2>Причины аварий</h2><p>офлайн и деградация</p></div></div>
          <div class="reason-list">
            ${data.reasons.map((reason) => `
              <div class="reason-row">
                <span>${esc(reason.text)}</span>
                <span class="bar ${reason.reason === 'LOS' || reason.reason === 'FiberCut' ? 'bad' : 'amber'}"><i style="width:${(reason.count / maxReason) * 100}%"></i></span>
                <b>${reason.count}</b>
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <div class="grid-2">
        <section class="panel">
          <div class="panel-head"><div><h2>Распределение Rx</h2><p>уровни приёма по всем ONT</p></div></div>
          <div class="reason-list">
            ${data.rxBins.map((bin, index) => `
              <div class="reason-row">
                <span>${esc(bin.label)} dBm</span>
                <span class="bar ${index >= 3 ? 'bad' : index === 2 ? 'amber' : ''}"><i style="width:${(bin.count / maxBin) * 100}%"></i></span>
                <b>${bin.count}</b>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><div><h2>Районы</h2><p>health и оптика</p></div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Район</th><th>OLT</th><th>ONT</th><th>Офлайн</th><th>Rx</th></tr></thead>
              <tbody>
                ${data.districts.map((district) => `
                  <tr>
                    <td>${esc(district.name)}</td>
                    <td class="num">${district.oltCount}</td>
                    <td class="num">${district.onts}</td>
                    <td class="num ${district.offline ? 'bad-text' : ''}">${district.offline}</td>
                    <td class="num">${dbm(district.avgRx)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head"><div><h2>Худшая оптика</h2><p>12 ONT с минимальным Rx</p></div><a class="panel-link" href="#/onts">все ONT</a></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ONT</th><th>OLT / порт</th><th>Район</th><th>Статус</th><th>Rx</th><th>Запас</th></tr></thead>
            <tbody>
              ${data.worst.map((ont) => `
                <tr data-ont="${esc(ont.id)}" tabindex="0">
                  <td><span class="sn">${esc(ont.sn)}</span><span class="cell-sub">${esc(ont.address)}</span></td>
                  <td>${esc(ont.oltName)}<span class="cell-sub">${esc(ont.portLabel)}</span></td>
                  <td>${esc(ont.district)}</td>
                  <td>${statusBadge(ont.status)}</td>
                  <td class="num"><span class="${rxClass(ont.rx)}">${dbm(ont.rx)}</span></td>
                  <td class="num ${ont.margin < 3 ? 'bad-text' : ont.margin < 8 ? 'warn-text' : ''}">${formatSigned(ont.margin)} дБ</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `);
  } catch (error) {
    if (token === state.routeToken) fail(error);
  }
}

/* ---------------- drawers ---------------- */

async function openOnt(id) {
  try {
    const ont = await api(`/api/onts/${encodeURIComponent(id)}`);
    showDrawer(renderOntDrawer(ont), ont.sn);
  } catch {
    toast('Не удалось открыть карточку ONT', true);
  }
}

async function openOlt(id) {
  try {
    const olt = await api(`/api/olts/${encodeURIComponent(id)}`);
    showDrawer(renderOltDrawer(olt), olt.name);
  } catch {
    toast('Не удалось открыть карточку OLT', true);
  }
}

async function openPort(id) {
  try {
    const port = await api(`/api/ports/${encodeURIComponent(id)}`);
    showDrawer(renderPortDrawer(port), port.label);
  } catch {
    toast('Не удалось открыть карточку порта', true);
  }
}

function showDrawer(html, title) {
  const drawer = $('#drawer');
  const backdrop = $('#drawerBackdrop');
  state.drawer = title;
  drawer.innerHTML = html;
  paintIcons(drawer);
  drawer.hidden = false;
  backdrop.hidden = false;
  requestAnimationFrame(() => {
    drawer.classList.add('open');
    backdrop.classList.add('open');
  });
  drawer.scrollTop = 0;
  setTimeout(() => {
    const body = $('.drawer-body', drawer);
    if (body) body.scrollTop = 0;
  }, 0);
}

function closeDrawer() {
  const drawer = $('#drawer');
  const backdrop = $('#drawerBackdrop');
  if (drawer.hidden) return;
  drawer.classList.remove('open');
  backdrop.classList.remove('open');
  setTimeout(() => {
    if (!drawer.classList.contains('open')) {
      drawer.hidden = true;
      backdrop.hidden = true;
      drawer.innerHTML = '';
    }
  }, 280);
  state.drawer = null;
}

function renderOntDrawer(ont) {
  const status = STATUS[ont.status] || STATUS.online;
  const history = ont.history || [];
  const events = ont.events || [];
  const facts = [
    ['OLT', `${ont.oltName}`],
    ['PON-порт', ont.portLabel],
    ['Район', ont.district],
    ['Вендор', `${ont.vendorName} · ${ont.technology}`],
    ['Модель', ont.model],
    ['MAC', ont.mac],
    ['VLAN', ont.vlan],
    ['ONU index', String(ont.onuIndex)],
    ['Line profile', ont.lineProfile],
    ['Service profile', ont.serviceProfile],
    ['ifIndex', String(ont.ifIndex)],
    ['Host ID', String(ont.hostId)],
    ['Последний ответ', relTime(ont.lastSeen)],
    ['Uptime', ont.uptimeDays ? `${ont.uptimeDays} дн` : '—'],
  ];

  return `
    <header class="drawer-head">
      <div>
        <div class="sub">${statusBadge(ont.status)}<span class="mono dim">${esc(ont.technology)}</span>${ont.duplicateGroup ? '<span class="badge badge-degraded"><i></i>дубль SN</span>' : ''}</div>
        <h2>${esc(ont.sn)}</h2>
        <div class="sub">${esc(ont.address)} · ${esc(ont.comment)}</div>
      </div>
      <button class="icon-btn" type="button" data-close aria-label="Закрыть">${ICONS.close}</button>
    </header>
    <div class="drawer-body">
      ${ont.reasonText ? `
        <div class="detail-card">
          <h3>Причина состояния</h3>
          <div class="detail-item" style="border-color:${ont.status === 'offline' ? 'rgba(255,122,138,.25)' : 'rgba(255,209,102,.25)'}">
            <small>${status.label}</small><b>${esc(ont.reasonText)}</b>
            <small style="margin-top:6px">с ${relTime(ont.statusSince)}</small>
          </div>
        </div>
      ` : ''}

      <div class="detail-card">
        <h3>Оптика</h3>
        <div class="optics-top">
          <div>
            <div class="optics-value ${rxToneClass(ont.rx)}">${dbmValue(ont.rx)}<small>dBm Rx</small></div>
            <div class="optics-meta"><span>Tx <b>${dbm(ont.tx)}</b></span><span>бюджет <b>${ont.budget} дБ</b></span></div>
          </div>
          <div class="head-actions">
            <span class="pill ${ont.margin < 3 ? 'pill-bad' : ont.margin < 8 ? 'pill-amber' : 'pill-mint'}">запас ${formatSigned(ont.margin)} дБ</span>
          </div>
        </div>
        ${sparkline(history, ont.status)}
        <div class="optics-meta" style="margin-top:8px">
          <span>Порог GPON <b>−27 dBm</b></span>
          <span>Точек <b>${history.length}</b></span>
          <span>Интервал <b>15 мин</b></span>
        </div>
      </div>

      <div class="detail-card">
        <h3>Паспорт</h3>
        <div class="detail-grid">
          ${facts.map(([label, value]) => `<div class="detail-item"><small>${label}</small><b>${esc(value)}</b></div>`).join('')}
        </div>
      </div>

      <div class="detail-card">
        <h3>События <span class="dim">${events.length}</span></h3>
        <div class="events">
          ${events.map((event) => `
            <div class="event">
              <span class="event-dot ${event.severity}"></span>
              <div class="event-body">
                <div class="event-title">${esc(event.title)}</div>
                <div class="event-meta">${relTime(event.at)} · ${esc(event.detail)}</div>
              </div>
            </div>
          `).join('') || '<div class="muted">Событий нет.</div>'}
        </div>
      </div>

      <div class="readonly-note"><b>Только чтение.</b> Регистрация, перезагрузка ONT, смена VLAN и профилей в PON-OPS недоступны. Это демонстрационный контур без записи в OLT.</div>
    </div>
  `;
}

function renderOltDrawer(olt) {
  const ports = olt.ports || [];
  return `
    <header class="drawer-head">
      <div>
        <div class="sub">${statusBadge(olt.status)}<span class="mono dim">${esc(olt.technology)}</span><span class="mono dim">${esc(olt.model)}</span></div>
        <h2>${esc(olt.name)}</h2>
        <div class="sub">${esc(olt.district)} · ${esc(olt.ip)} · ${esc(olt.vendorName)}</div>
      </div>
      <button class="icon-btn" type="button" data-close aria-label="Закрыть">${ICONS.close}</button>
    </header>
    <div class="drawer-body">
      <div class="detail-grid">
        <div class="detail-item"><small>ONT</small><b>${olt.ontCount}</b></div>
        <div class="detail-item"><small>В сети</small><b>${olt.online}</b></div>
        <div class="detail-item"><small>Деградация</small><b class="warn-text">${olt.degraded}</b></div>
        <div class="detail-item"><small>Офлайн</small><b class="bad-text">${olt.offline}</b></div>
        <div class="detail-item"><small>Порты</small><b>${olt.busyPorts} / ${olt.portCount}</b></div>
        <div class="detail-item"><small>Средний Rx</small><b>${dbm(olt.avgRx)}</b></div>
        <div class="detail-item"><small>Худший Rx</small><b class="bad-text">${dbm(olt.worstRx)}</b></div>
        <div class="detail-item"><small>Uptime</small><b>${olt.uptimeDays} дн</b></div>
      </div>

      <div class="detail-card">
        <h3>Health</h3>
        <div class="olt-health-top"><span>${olt.online} в сети · ${olt.degraded} деградация · ${olt.offline} офлайн</span><b>${olt.healthPct}%</b></div>
        <span class="bar ${toneBar(olt.healthPct)}"><i style="width:${olt.healthPct}%"></i></span>
      </div>

      <div class="detail-card">
        <h3>PON-порты <span class="dim">${ports.length}</span></h3>
        <div class="port-grid">
          ${ports.map((port) => `
            <div class="port-card" data-port="${esc(port.id)}" tabindex="0" role="button">
              <div class="port-top"><span class="port-label">${esc(port.label)}</span>${statusBadge(port.status)}</div>
              <div class="port-meta"><span>${esc(port.district)}</span><span>${port.ontCount} ONT</span></div>
              <div class="port-meta"><span>Rx ${dbm(port.avgRx)}</span><span>${port.free ? 'свободен' : `health ${port.healthPct}%`}</span></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="detail-card">
        <h3>Проблемные ONT <span class="dim">${olt.problems.length}</span></h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>SN</th><th>Порт</th><th>Статус</th><th>Rx</th></tr></thead>
            <tbody>
              ${olt.problems.map((ont) => `
                <tr data-ont="${esc(ont.id)}" tabindex="0">
                  <td><span class="sn">${esc(ont.sn)}</span><span class="cell-sub">${esc(ont.address)}</span></td>
                  <td>${esc(ont.portLabel)}</td>
                  <td>${statusBadge(ont.status)}</td>
                  <td class="num"><span class="${rxClass(ont.rx)}">${dbm(ont.rx)}</span></td>
                </tr>
              `).join('') || '<tr><td colspan="4"><div class="muted">Проблем нет.</div></td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="readonly-note"><b>Только чтение.</b> PON-OPS не меняет профили, VLAN и не перезагружает OLT.</div>
    </div>
  `;
}

function renderPortDrawer(port) {
  return `
    <header class="drawer-head">
      <div>
        <div class="sub">${statusBadge(port.status)}<span class="mono dim">${esc(port.technology)}</span><span class="mono dim">splitter ${esc(port.splitter)}</span></div>
        <h2>${esc(port.oltName)} · ${esc(port.label)}</h2>
        <div class="sub">${esc(port.district)} · ${port.ontCount} ONT · health ${port.healthPct}%</div>
      </div>
      <button class="icon-btn" type="button" data-close aria-label="Закрыть">${ICONS.close}</button>
    </header>
    <div class="drawer-body">
      <div class="detail-grid">
        <div class="detail-item"><small>В сети</small><b class="ok-text">${port.online}</b></div>
        <div class="detail-item"><small>Деградация</small><b class="warn-text">${port.degraded}</b></div>
        <div class="detail-item"><small>Офлайн</small><b class="bad-text">${port.offline}</b></div>
        <div class="detail-item"><small>Средний Rx</small><b>${dbm(port.avgRx)}</b></div>
        <div class="detail-item"><small>Худший Rx</small><b class="bad-text">${dbm(port.worstRx)}</b></div>
        <div class="detail-item"><small>OLT</small><b>${esc(port.olt.model)}</b></div>
      </div>

      ${port.reasons.length ? `
        <div class="detail-card">
          <h3>Причины</h3>
          <div class="head-actions" style="justify-content:flex-start">
            ${port.reasons.map((reason) => `<span class="badge ${reason.reason === 'RxLow' || reason.reason === 'BudgetCritical' ? 'badge-degraded' : 'badge-offline'}"><i></i>${esc(reason.text)} · ${reason.count}</span>`).join('')}
          </div>
        </div>
      ` : ''}

      <div class="detail-card">
        <h3>ONT на порту <span class="dim">${port.onts.length}</span></h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ONT</th><th>Статус</th><th>Rx</th><th>Tx</th><th>Запас</th></tr></thead>
            <tbody>
              ${port.onts.map((ont) => `
                <tr data-ont="${esc(ont.id)}" tabindex="0">
                  <td><span class="sn">${esc(ont.sn)}</span><span class="cell-sub">${esc(ont.address)}</span></td>
                  <td>${statusBadge(ont.status)}</td>
                  <td class="num"><span class="${rxClass(ont.rx)}">${dbm(ont.rx)}</span></td>
                  <td class="num">${dbm(ont.tx)}</td>
                  <td class="num">${formatSigned(ont.margin)}</td>
                </tr>
              `).join('') || '<tr><td colspan="5"><div class="muted">Порт свободен.</div></td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="readonly-note"><b>Только чтение.</b> Порт показан как срез телеметрии: без изменения сплиттера, профилей и регистрации ONT.</div>
    </div>
  `;
}

/* ---------------- global search ---------------- */

let searchTimer = null;

function scheduleSearch(value) {
  clearTimeout(searchTimer);
  const q = value.trim();
  if (q.length < 2) {
    $('#searchPop').hidden = true;
    return;
  }
  searchTimer = setTimeout(() => runSearch(q), 220);
}

async function runSearch(q) {
  const token = ++state.searchToken;
  try {
    const data = await api(`/api/search?q=${encodeURIComponent(q)}`);
    if (token !== state.searchToken) return;
    const total = data.onts.length + data.olts.length + data.ports.length;
    if (!total) {
      $('#searchPop').innerHTML = `<div class="search-empty">Ничего не найдено по «${esc(q)}»</div>`;
      $('#searchPop').hidden = false;
      return;
    }
    const group = (label, items) => items.length
      ? `<div class="search-group">${label}</div>${items.map((item) => {
        if (label === 'ONT') {
          return `<a class="search-item" href="#/onts" data-kind="ont" data-id="${esc(item.id)}"><b>${esc(item.sn)}</b><span>${esc(item.oltName)} · ${esc(item.portLabel)}</span><em>${esc(item.address)}</em></a>`;
        }
        if (label === 'OLT') {
          return `<a class="search-item" href="#/olts" data-kind="olt" data-id="${esc(item.id)}"><b>${esc(item.name)}</b><span>${esc(item.model)} · ${esc(item.district)}</span><em>${esc(item.ip)}</em></a>`;
        }
        return `<a class="search-item" href="#/ports" data-kind="port" data-id="${esc(item.id)}"><b>${esc(item.oltName)} ${esc(item.label)}</b><span>${esc(item.district)}</span><em>${item.ontCount} ONT</em></a>`;
      }).join('')}`
      : '';
    $('#searchPop').innerHTML = group('ONT', data.onts) + group('OLT', data.olts) + group('Порты', data.ports);
    $('#searchPop').hidden = false;
  } catch {
    $('#searchPop').hidden = true;
  }
}

/* ---------------- sparkline ---------------- */

function sparkline(history, status) {
  if (!history.length) return '<div class="readonly-note">История Rx ещё не накоплена.</div>';
  const width = 520;
  const height = 130;
  const pad = 8;
  const values = history.map((point) => point.rx).filter((rx) => typeof rx === 'number');
  if (!values.length) return '<div class="readonly-note">Нет измерений Rx.</div>';

  let min = Math.min(...values, -28);
  let max = Math.max(...values, -8);
  min = Math.floor(min - 1);
  max = Math.ceil(max + 1);
  const span = max - min || 1;
  const xAt = (index) => pad + (index / Math.max(1, history.length - 1)) * (width - pad * 2);
  const yAt = (rx) => pad + ((max - rx) / span) * (height - pad * 2);

  const segments = [];
  let current = [];
  history.forEach((point, index) => {
    if (typeof point.rx === 'number') current.push([xAt(index), yAt(point.rx)]);
    else if (current.length) {
      segments.push(current);
      current = [];
    }
  });
  if (current.length) segments.push(current);

  const lines = segments.map((segment) => {
    const d = segment.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return `<path class="line ${status === 'offline' ? 'bad' : status === 'degraded' ? 'warn' : ''}" d="${d}"/>`;
  }).join('');

  const areaSegment = segments[segments.length - 1] || [];
  const area = areaSegment.length
    ? `<path class="area" d="${areaSegment.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} L${areaSegment[areaSegment.length - 1][0].toFixed(1)},${height - pad} L${areaSegment[0][0].toFixed(1)},${height - pad} Z"/>`
    : '';

  const grid = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const y = pad + ratio * (height - pad * 2);
    return `<line class="grid" x1="${pad}" y1="${y.toFixed(1)}" x2="${width - pad}" y2="${y.toFixed(1)}"/>`;
  }).join('');
  const warnY = yAt(-25);
  const badY = yAt(-27);
  const lastSegment = segments[segments.length - 1] || [];
  const last = lastSegment[lastSegment.length - 1];

  return `
    <svg class="spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="История Rx">
      ${grid}
      <line class="threshold" x1="${pad}" y1="${warnY.toFixed(1)}" x2="${width - pad}" y2="${warnY.toFixed(1)}"/>
      <line class="threshold-bad" x1="${pad}" y1="${badY.toFixed(1)}" x2="${width - pad}" y2="${badY.toFixed(1)}"/>
      ${area}${lines}
      ${last ? `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3" fill="currentColor" class="${status === 'offline' ? 'bad-text' : status === 'degraded' ? 'warn-text' : 'ok-text'}"/>` : ''}
      <text x="${pad}" y="${height - 2}">${clock(history[0].at)}</text>
      <text x="${width - pad}" y="${height - 2}" text-anchor="end">${clock(history[history.length - 1].at)}</text>
    </svg>
  `;
}

/* ---------------- helpers ---------------- */

function statusBadge(status) {
  const meta = STATUS[status] || STATUS.online;
  return `<span class="badge badge-${meta.cls}"><i></i>${meta.label}</span>`;
}

function selectOptions(items, selected, placeholder) {
  const head = placeholder == null ? '' : `<option value="">${esc(placeholder)}</option>`;
  return head + items.map(([value, label]) => `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`).join('');
}

function toneBar(pct) {
  if (pct < 60) return 'bad';
  if (pct < 85) return 'amber';
  return '';
}

function marginBar(margin) {
  if (margin < 3) return 'bad';
  if (margin < 8) return 'amber';
  return '';
}

function marginWidth(margin) {
  return clamp(((margin + 2) / 16) * 100, 4, 100);
}

function rxClass(rx) {
  if (rx == null) return 'dim';
  if (rx > -10) return 'warn-text';
  if (rx >= -25) return 'ok-text';
  if (rx >= -27) return 'warn-text';
  return 'bad-text';
}

function rxToneClass(rx) {
  if (rx == null) return 'dim';
  if (rx > -10) return 'warn';
  if (rx >= -25) return 'good';
  if (rx >= -27) return 'warn';
  return 'bad';
}

function dbm(value) {
  return typeof value === 'number' && Number.isFinite(value) ? `${formatNumber(value, 1)} dBm` : '—';
}

function dbmValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? formatNumber(value, 1) : '—';
}

function formatNumber(value, digits = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toFixed(digits).replace('-', '−');
}

function formatSigned(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const text = value.toFixed(1).replace('-', '−');
  return value > 0 ? `+${text}` : text;
}

function share(part, total) {
  return total ? Math.round((part / total) * 1000) / 10 : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clock(timestamp) {
  if (!timestamp) return '—';
  return new Date(timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function relTime(timestamp) {
  if (!timestamp) return '—';
  const seconds = Math.max(0, Math.round((Date.now() - new Date(timestamp).getTime()) / 1000));
  if (seconds < 10) return 'только что';
  if (seconds < 60) return `${seconds} с назад`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} ч назад`;
  return `${Math.round(hours / 24)} дн назад`;
}

function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

let toastTimer = null;

function toast(message, bad = false) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.toggle('bad', bad);
  node.hidden = false;
  requestAnimationFrame(() => node.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.classList.remove('show');
    setTimeout(() => {
      if (!node.classList.contains('show')) node.hidden = true;
    }, 220);
  }, 3200);
}
