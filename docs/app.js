'use strict';

const STORAGE = {
  events: 'skywatch.events.v1',
  favorites: 'skywatch.favorites.v1',
  settings: 'skywatch.settings.v1',
  shelters: 'skywatch.shelters.v1'
};
const DEFAULT_FEED_URL = 'https://api.errata.page/api/alerts/?series=0';

// Координаты ниже — только ориентиры административных центров для подписи региона.
// Они никогда не обозначают место обнаружения, запуска или движения объекта.
const REGIONS = [
  ['Адыгея',44.61,40.10],['Алтайский край',53.35,83.76],['Республика Алтай',51.96,85.96],['Амурская область',50.29,127.53],['Архангельская область',64.54,40.52],['Астраханская область',46.35,48.04],['Башкортостан',54.74,55.97],['Белгородская область',50.60,36.59],['Брянская область',53.24,34.36],['Бурятия',51.83,107.58],['Владимирская область',56.13,40.41],['Волгоградская область',48.71,44.51],['Вологодская область',59.22,39.89],['Воронежская область',51.66,39.20],['Дагестан',42.98,47.50],['Еврейская автономная область',48.79,132.92],['Забайкальский край',52.03,113.50],['Ивановская область',56.99,40.97],['Ингушетия',43.17,44.81],['Иркутская область',52.29,104.28],['Кабардино-Балкария',43.48,43.61],['Калининградская область',54.71,20.51],['Калмыкия',46.31,44.27],['Калужская область',54.51,36.26],['Камчатский край',53.04,158.65],['Карачаево-Черкесия',44.22,42.05],['Карелия',61.79,34.36],['Кемеровская область',55.35,86.09],['Кировская область',58.60,49.67],['Коми',61.67,50.84],['Костромская область',57.77,40.93],['Краснодарский край',45.04,38.98],['Красноярский край',56.01,92.87],['Крым',44.95,34.10],['Севастополь',44.62,33.53],['Курганская область',55.45,65.34],['Курская область',51.73,36.19],['Ленинградская область',59.95,30.30],['Липецкая область',52.61,39.59],['Магаданская область',59.56,150.80],['Марий Эл',56.63,47.89],['Мордовия',54.18,45.18],['Москва',55.75,37.62],['Московская область',55.75,37.62],['Мурманская область',68.97,33.08],['Ненецкий автономный округ',67.64,53.01],['Нижегородская область',56.32,44.00],['Новгородская область',58.52,31.27],['Новосибирская область',55.03,82.92],['Омская область',54.99,73.37],['Оренбургская область',51.77,55.10],['Орловская область',52.97,36.06],['Пензенская область',53.20,45.00],['Пермский край',58.01,56.23],['Приморский край',43.12,131.89],['Псковская область',57.82,28.33],['Ростовская область',47.22,39.72],['Рязанская область',54.63,39.74],['Самарская область',53.20,50.10],['Санкт-Петербург',59.93,30.31],['Саратовская область',51.53,46.03],['Саха (Якутия)',62.03,129.73],['Сахалинская область',46.96,142.74],['Свердловская область',56.84,60.61],['Северная Осетия — Алания',43.02,44.68],['Смоленская область',54.78,32.05],['Ставропольский край',45.04,41.97],['Тамбовская область',52.72,41.45],['Татарстан',55.79,49.12],['Тверская область',56.86,35.91],['Томская область',56.50,84.97],['Тульская область',54.19,37.62],['Тыва',51.72,94.45],['Тюменская область',57.15,65.53],['Удмуртия',56.85,53.20],['Ульяновская область',54.31,48.37],['Хабаровский край',48.48,135.08],['Хакасия',53.72,91.44],['Ханты-Мансийский автономный округ',61.00,69.02],['Челябинская область',55.16,61.40],['Чечня',43.32,45.69],['Чувашия',56.14,47.25],['Чукотский автономный округ',64.73,177.51],['Ямало-Ненецкий автономный округ',66.09,76.68],['Ярославская область',57.63,39.87],
  ['Донецк (территория с особым статусом)',48.00,37.80],['Луганск (территория с особым статусом)',48.57,39.31],['Запорожская область (территория с особым статусом)',47.84,35.14],['Херсонская область (территория с особым статусом)',46.64,32.62]
].map(([name, lat, lng]) => ({ name, lat, lng }));

const REGION_NAMES_BY_CODE = {
  'RU-AD':'Адыгея','RU-ALT':'Алтайский край','RU-AMU':'Амурская область','RU-ARK':'Архангельская область','RU-AST':'Астраханская область',
  'RU-BEL':'Белгородская область','RU-BRY':'Брянская область','RU-BU':'Бурятия','RU-VLA':'Владимирская область','RU-VGG':'Волгоградская область',
  'RU-VLG':'Вологодская область','RU-VOR':'Воронежская область','RU-DA':'Дагестан','RU-YEV':'Еврейская автономная область','RU-ZAB':'Забайкальский край',
  'RU-IVA':'Ивановская область','RU-IN':'Ингушетия','RU-IRK':'Иркутская область','RU-KB':'Кабардино-Балкария','RU-KGD':'Калининградская область',
  'RU-KL':'Калмыкия','RU-KLU':'Калужская область','RU-KAM':'Камчатский край','RU-KC':'Карачаево-Черкесия','RU-KR':'Карелия',
  'RU-KEM':'Кемеровская область','RU-KIR':'Кировская область','RU-KO':'Коми','RU-KOS':'Костромская область','RU-KDA':'Краснодарский край',
  'RU-KYA':'Красноярский край','UA-43':'Крым','RU-KGN':'Курганская область','RU-KRS':'Курская область','RU-LEN':'Ленинградская область',
  'RU-LIP':'Липецкая область','RU-MAG':'Магаданская область','RU-ME':'Марий Эл','RU-MO':'Мордовия','RU-MOS':'Москва',
  'RU-MOW':'Московская область','RU-MUR':'Мурманская область','RU-NEN':'Ненецкий автономный округ','RU-NIZ':'Нижегородская область','RU-NGR':'Новгородская область',
  'RU-NVS':'Новосибирская область','RU-OMS':'Омская область','RU-ORE':'Оренбургская область','RU-ORL':'Орловская область','RU-PNZ':'Пензенская область',
  'RU-PER':'Пермский край','RU-PRI':'Приморский край','RU-PSK':'Псковская область','RU-AL':'Республика Алтай','RU-BA':'Башкортостан',
  'RU-ROS':'Ростовская область','RU-RYA':'Рязанская область','RU-SAM':'Самарская область','RU-SPE':'Санкт-Петербург','RU-SAR':'Саратовская область',
  'RU-SAK':'Сахалинская область','RU-SVE':'Свердловская область','RU-SE':'Северная Осетия — Алания','UA-40':'Севастополь','RU-SMO':'Смоленская область','RU-STA':'Ставропольский край',
  'RU-TAM':'Тамбовская область','RU-TA':'Татарстан','RU-TVE':'Тверская область','RU-TOM':'Томская область','RU-TUL':'Тульская область',
  'RU-TY':'Тыва','RU-TYU':'Тюменская область','RU-UD':'Удмуртия','RU-ULY':'Ульяновская область','RU-KHA':'Хабаровский край',
  'RU-KK':'Хакасия','RU-KHM':'Ханты-Мансийский автономный округ','RU-CHE':'Челябинская область','RU-CE':'Чечня','RU-CU':'Чувашия',
  'RU-CHU':'Чукотский автономный округ','RU-SA':'Саха (Якутия)','RU-YAN':'Ямало-Ненецкий автономный округ','RU-YAR':'Ярославская область'
};
const REGION_CODE_BY_NAME = Object.fromEntries(Object.entries(REGION_NAMES_BY_CODE).map(([code, name]) => [name, code]));

let events = loadJSON(STORAGE.events, []);
let favorites = loadJSON(STORAGE.favorites, []).filter(name => typeof name === 'string' && !!REGION_CODE_BY_NAME[name]);
let shelters = loadJSON(STORAGE.shelters, []);
const storedSettings = loadJSON(STORAGE.settings, null);
let settings = Object.assign({ favoritesOnly: true, soundEnabled: false, voiceEnabled: false, keepAwake: false, feedUrl: DEFAULT_FEED_URL }, storedSettings || {});
if (!storedSettings || storedSettings.feedUrl === './data/events.json') settings.feedUrl = DEFAULT_FEED_URL;
let map = null;
let wakeLockSentinel = null;
let shelterBearingTarget = null;
let compassHeading = null;
let compassListener = null;
let compassOrientationEvent = null;
let regionMarkersLayer = null;
const regionMarkerIndex = new Map();
let currentFeedFilter = 'all';
let eventVisibleCount = 100;
let historyVisibleCount = 100;
let previousEventIds = new Set(events.map(e => e.id));
let feedTimer = null;
let feedPolling = false;
let streamConnection = null;
let streamAvailable = false;
let sourceSummary = { relayCount: 0, officialCount: 0, officialDeciding: 0, updatedAt: null, relayNames: [], officialNames: [] };
let feedState = settings.feedUrl ? 'checking' : 'disconnected';

function loadJSON(key, fallback) {
  try { const parsed = JSON.parse(localStorage.getItem(key)); return parsed ?? fallback; }
  catch (_) { return fallback; }
}
function saveAll() {
  localStorage.setItem(STORAGE.events, JSON.stringify(events));
  localStorage.setItem(STORAGE.favorites, JSON.stringify(favorites));
  localStorage.setItem(STORAGE.settings, JSON.stringify(settings));
  localStorage.setItem(STORAGE.shelters, JSON.stringify(shelters));
}
function syncNativeSubscriptions() {
  try {
    if (window.SkyWatchNative && typeof window.SkyWatchNative.setMonitoredRegions === 'function') {
      const codes = favorites.map(name => REGION_CODE_BY_NAME[name]).filter(Boolean);
      window.SkyWatchNative.setMonitoredRegions(JSON.stringify([...new Set(codes)]));
    }
  } catch (_) {}
}
function safeText(value, max = 1200) { return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max); }
function fmtDate(value, withSeconds = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Время неизвестно';
  return new Intl.DateTimeFormat('ru-RU', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', ...(withSeconds ? {second:'2-digit'} : {}) }).format(date);
}
function eventTypeLabel(type) { return ({uav:'Опасность БПЛА', missile:'Ракетная опасность', both:'Ракетная опасность и опасность БПЛА', air:'Авиационная опасность', cancelled:'Отбой / отмена', info:'Информационное сообщение'})[type] || 'Информационное сообщение'; }
function trustLabel(trust) { return trust === 'official' ? 'КАНАЛ ВЛАСТЕЙ · ПО ДАННЫМ АГРЕГАТОРА' : 'РЕТРАНСЛЯТОР / НЕЗАВИСИМЫЙ АГРЕГАТОР'; }
const LIVE_STATUS_MAX_AGE_MS = 6 * 60 * 60 * 1000;
function toDate(value) {
  if (typeof value === 'number' || (typeof value === 'string' && /^\d{10,13}$/.test(value.trim()))) {
    const n = Number(value);
    return new Date(n < 1e12 ? n * 1000 : n);
  }
  return new Date(value);
}
function isEventFresh(event) {
  const age = Date.now() - toDate(event.publishedAt).getTime();
  return event.stale !== true && Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= LIVE_STATUS_MAX_AGE_MS;
}
function statusLabel(status, event = null) {
  if (status === 'active' && event && !isEventFresh(event)) return 'УСТАРЕЛО';
  return status === 'cancelled' ? 'ОТБОЙ' : status === 'active' ? 'АКТИВНО' : 'ИНФОРМАЦИЯ';
}
function getRegion(name) { return REGIONS.find(r => r.name.toLocaleLowerCase('ru') === String(name).toLocaleLowerCase('ru')) || null; }
function latestRegionEvent(regionName) {
  return events.filter(e => e.region.toLocaleLowerCase('ru') === regionName.toLocaleLowerCase('ru'))
    .sort((a,b) => new Date(b.publishedAt) - new Date(a.publishedAt))[0] || null;
}
function regionState(regionName) {
  const entry = latestRegionEvent(regionName);
  if (!entry) return { state:'unknown', text:'Нет сведений', event:null };
  if (entry.stale || !isEventFresh(entry)) return { state:'stale', text:'Нет свежего обновления. Уточните по официальным каналам', event:entry };
  if (entry.status === 'cancelled') return { state:'clear', text:'В агрегаторе опубликован отбой', event:entry };
  if (entry.status === 'active') return { state: entry.trust === 'official' ? 'alert' : 'unconfirmed', text: entry.trust === 'official' ? 'Источник помечен как официальный' : 'Есть неподтверждённое сообщение', event:entry };
  return { state:'unknown', text:'Информационное сообщение', event:entry };
}
function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3200);
}
function stableEventId(raw, fields) {
  const supplied = safeText(raw.id || raw.guid || raw.link, 100).trim();
  if (supplied) return supplied;
  const input = fields.join('|'); let hash = 2166136261;
  for (let i=0;i<input.length;i++) { hash ^= input.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return `evt-${(hash >>> 0).toString(16)}`;
}
function normalizeEvent(raw, index = 0) {
  if (!raw || typeof raw !== 'object') throw new Error(`Запись ${index + 1}: ожидался объект.`);
  const region = safeText(raw.region, 120).trim();
  const source = safeText(raw.source, 160).trim();
  const text = safeText(raw.text || raw.message, 1200).trim();
  const type = ['uav','missile','both','air','cancelled','info'].includes(raw.type) ? raw.type : 'info';
  const status = ['active','cancelled','info'].includes(raw.status) ? raw.status : (type === 'cancelled' ? 'cancelled' : 'active');
  const trust = raw.trust === 'official' ? 'official' : 'unconfirmed';
  const date = toDate(raw.publishedAt || raw.published_at || raw.timestamp || Date.now());
  if (!region || !source || !text || Number.isNaN(date.getTime())) throw new Error(`Запись ${index + 1}: нужны region, source, text и корректный publishedAt.`);
  if (region.length > 120 || source.length > 160) throw new Error(`Запись ${index + 1}: слишком длинное название региона или источника.`);
  return {
    id: stableEventId(raw, [region, source, type, status, date.toISOString(), text]),
    region, source, text, type, status, trust,
    publishedAt: date.toISOString(),
    updatedAt: toDate(raw.updatedAt || raw.updated_at || date).toISOString(),
    url: safeUrl(raw.url || raw.link || ''),
    stale: raw.stale === true,
    origin: raw.origin === 'feed' ? 'feed' : 'manual'
  };
}
function safeUrl(value) {
  try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) ? url.href : ''; }
  catch (_) { return ''; }
}
function validateImport(data) {
  const rows = Array.isArray(data) ? data : (Array.isArray(data.events) ? data.events : null);
  if (!rows) throw new Error('В JSON должен быть массив сообщений или объект с массивом events.');
  if (rows.length > 5000) throw new Error('В одном файле допускается не более 5000 сообщений.');
  return rows.map((row, index) => normalizeEvent(row, index));
}
function renderMetrics() {
  const activeOfficial = events.filter(e => e.status === 'active' && e.trust === 'official' && isEventFresh(e));
  const activeAll = events.filter(e => e.status === 'active' && isEventFresh(e));
  const distinct = new Set(events.map(e => e.region.toLocaleLowerCase('ru')));
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const recent = events.filter(e => new Date(e.publishedAt).getTime() >= since);
  document.getElementById('metricActive').textContent = activeOfficial.length;
  document.getElementById('metricRegions').textContent = distinct.size;
  document.getElementById('metric24h').textContent = recent.length;
  document.getElementById('metricSources').textContent = feedState === 'connected' ? 'Подключен' : feedState === 'error' ? 'Ошибка связи' : 'Нет связи';
  document.getElementById('activeCount').textContent = activeAll.length;
  document.getElementById('lastCheck').textContent = settings.feedLastSuccess ? fmtDate(settings.feedLastSuccess) : (events.length ? 'локальный импорт' : 'ещё не выполнялась');
}
function eventCard(event) {
  const card = createEl('article','event-item');
  const top = createEl('div','event-item-top');
  top.append(createEl('strong','event-region',event.region), createEl('time','event-time',fmtDate(event.publishedAt)));
  card.append(top, createEl('p','event-text',event.text));
  const meta = createEl('div','event-meta');
  const visibleStatus = statusLabel(event.status, event);
  const statusClass = visibleStatus === 'УСТАРЕЛО' ? 'stale' : event.status;
  meta.append(createEl('span','type-pill',eventTypeLabel(event.type)), createEl('span',`trust-pill ${event.trust}`,trustLabel(event.trust)), createEl('span',`status-pill ${statusClass}`,visibleStatus), createEl('span','source-label',`Источник: ${event.source}`));
  card.append(meta);
  if (event.url) {
    const link = createEl('a','source-label','Открыть источник ↗');
    link.href = event.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.style.display = 'inline-block'; link.style.marginTop = '7px';
    card.append(link);
  }
  return card;
}
function renderRecentFeed() {
  const host = document.getElementById('recentFeed');
  host.replaceChildren();
  let list = [...events].sort((a,b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  if (currentFeedFilter === 'official') list = list.filter(e => e.trust === 'official');
  if (currentFeedFilter === 'unconfirmed') list = list.filter(e => e.trust !== 'official');
  list = list.slice(0, 12);
  if (!list.length) {
    const empty = createEl('div','empty-state');
    empty.append(createEl('div','empty-symbol','⌁'), createEl('strong','',events.length ? 'Нет сообщений в этом фильтре' : 'Событий пока нет'), createEl('p','',events.length ? 'Выберите другой фильтр.' : 'После импорта публичных сообщений они появятся здесь. Реальные тревоги сейчас не поступают.'));
    host.append(empty); return;
  }
  list.forEach(e => host.append(eventCard(e)));
}
function renderAllEvents(loadMore = false) {
  if (!loadMore) eventVisibleCount = 100;
  const host = document.getElementById('allEvents');
  host.replaceChildren();
  const query = document.getElementById('eventSearch').value.trim().toLocaleLowerCase('ru');
  const type = document.getElementById('eventTypeFilter').value;
  const trust = document.getElementById('eventTrustFilter').value;
  let list = [...events].sort((a,b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  list = list.filter(e => (!query || `${e.region} ${e.source} ${e.text}`.toLocaleLowerCase('ru').includes(query)) && (type === 'all' || e.type === type) && (trust === 'all' || e.trust === trust));
  if (!list.length) {
    const empty = createEl('div','empty-state table-empty');
    empty.append(createEl('div','empty-symbol','≋'), createEl('strong','',events.length ? 'Ничего не найдено' : 'Нет импортированных событий'), createEl('p','',events.length ? 'Попробуйте изменить фильтры.' : 'Добавьте JSON с сообщениями из официальных или проверяемых публичных источников.'));
    host.append(empty); return;
  }
  list.slice(0,eventVisibleCount).forEach(e => {
    const row = createEl('article','event-table-row');
    const main = createEl('div'); main.append(createEl('div','table-event-title',`${eventTypeLabel(e.type)} · ${e.region}`), createEl('div','table-event-sub',e.text));
    row.append(main, createEl('div','table-source',e.source), createEl('time','table-time',fmtDate(e.publishedAt)), createEl('div',`trust-pill ${e.trust}`,trustLabel(e.trust)));
    host.append(row);
  });
  if(list.length>eventVisibleCount){const more=createEl('button','outline-btn events-more',`Показать ещё (${list.length-eventVisibleCount})`);more.type='button';more.addEventListener('click',()=>{eventVisibleCount+=100;renderAllEvents(true);});host.append(more);}
}
function renderRegionGrid() {
  const host = document.getElementById('regionGrid'); host.replaceChildren();
  const query = document.getElementById('regionSearch').value.trim().toLocaleLowerCase('ru');
  const sort = document.getElementById('regionSort').value;
  let list = REGIONS.filter(r => r.name.toLocaleLowerCase('ru').includes(query));
  if (sort === 'favorite') list.sort((a,b) => Number(favorites.includes(b.name))-Number(favorites.includes(a.name)) || a.name.localeCompare(b.name,'ru'));
  else if (sort === 'status') list.sort((a,b) => stateRank(regionState(a.name).state)-stateRank(regionState(b.name).state) || a.name.localeCompare(b.name,'ru'));
  else list.sort((a,b) => a.name.localeCompare(b.name,'ru'));
  list.forEach(region => {
    const state = regionState(region.name);
    const card = createEl('article','region-card');
    const top = createEl('div','region-card-top');
    top.append(createEl('strong','',region.name));
    const supported = !!REGION_CODE_BY_NAME[region.name];
    const star = createEl('button',`star-btn ${favorites.includes(region.name)?'active':''}`,favorites.includes(region.name)?'★':'☆');
    star.type='button'; star.disabled=!supported;
    star.title=supported ? (favorites.includes(region.name)?'Убрать из избранного':'Добавить в избранное') : 'Этот регион не поддерживается текущим API';
    star.setAttribute('aria-label',star.title);
    star.addEventListener('click',()=>toggleFavorite(region.name)); top.append(star);
    card.append(top,createEl('small','',state.event?`${state.event.source} · ${fmtDate(state.event.publishedAt)}`:'Событий нет в локальном наборе'));
    const status = createEl('div','region-status'); status.append(createEl('i',`status-mini ${state.state==='alert'?'alert':state.state==='unconfirmed'?'unconfirmed':state.state==='clear'?'clear':state.state==='stale'?'stale':''}`),createEl('span','',state.text)); card.append(status);
    host.append(card);
  });
  if (!list.length) host.append(createEl('div','empty-state','Регион не найден'));
}
function stateRank(state){return ({alert:0,unconfirmed:1,clear:2,stale:3,unknown:4})[state] ?? 5;}
function renderFavorites() {
  const manager = document.getElementById('favoriteManager');
  manager.replaceChildren();
  const query = document.getElementById('favoriteSearch').value.trim().toLocaleLowerCase('ru');
  REGIONS
    .filter(region => region.name.toLocaleLowerCase('ru').includes(query))
    .sort((a,b) => a.name.localeCompare(b.name,'ru'))
    .forEach(region => {
      const row = createEl('div','favorite-option');
      const supported = !!REGION_CODE_BY_NAME[region.name];
      const selected = favorites.includes(region.name);
      const star = createEl('button',`favorite-star ${selected ? 'active' : ''}`,selected ? '★' : '☆');
      star.type = 'button';
      star.disabled = !supported;
      star.setAttribute('aria-pressed',selected ? 'true' : 'false');
      star.setAttribute('aria-label',(selected ? 'Убрать из избранного: ' : 'Добавить в избранное: ') + region.name);
      star.title = supported
        ? (selected ? 'Убрать из избранного' : 'Добавить в избранное')
        : 'Текущий источник не предоставляет статус для этого региона';
      star.addEventListener('click',() => toggleFavorite(region.name));
      row.append(star,createEl('span','favorite-option-name',region.name));
      if (!supported) row.append(createEl('small','favorite-option-note','Нет в источнике'));
      manager.append(row);
    });
}
function renderFavoritePreview() {
  const host = document.getElementById('favoritePreview'); host.replaceChildren();
  if (!favorites.length) { host.append(createEl('div','favorite-empty','Добавьте регионы в избранное, чтобы видеть их статус на главном экране.')); return; }
  favorites.forEach(name => {
    const state = regionState(name); const card=createEl('div','favorite-card');
    card.append(createEl('strong','',name),createEl('small','',state.text));
    host.append(card);
  });
}
function renderHistory() {
  const host=document.getElementById('historyList');host.replaceChildren();
  const active=events.filter(e=>e.status==='active'&&isEventFresh(e)).length;const official=events.filter(e=>e.trust==='official').length;
  const summary=document.getElementById('historySummary');summary.replaceChildren();
  [[events.length,'СОБЫТИЙ В ЖУРНАЛЕ'],[official,'С ОТМЕТКОЙ ОФИЦИАЛЬНОСТИ'],[active,'СВЕЖИХ АКТИВНЫХ СТАТУСОВ']].forEach(([num,label])=>{const box=createEl('div','history-stat');box.append(createEl('span','',label),createEl('strong','',num));summary.append(box);});
  const sortedEvents=[...events].sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt));
  sortedEvents.slice(0,historyVisibleCount).forEach(e=>{const row=createEl('div','history-entry');const left=createEl('div');left.append(createEl('strong','',`${e.region} — ${eventTypeLabel(e.type)}`),createEl('small','',`${e.source} · ${trustLabel(e.trust)} · ${statusLabel(e.status, e)}`));row.append(left,createEl('time','',fmtDate(e.publishedAt)));host.append(row);});
  if(sortedEvents.length>historyVisibleCount){const more=createEl('button','outline-btn history-more',`Показать ещё (${sortedEvents.length-historyVisibleCount})`);more.type='button';more.addEventListener('click',()=>{historyVisibleCount+=100;renderHistory();});host.append(more);}
  if(!events.length)host.append(createEl('div','empty-state','История пока пуста'));
}
function toggleFavorite(name) {
  if (!REGION_CODE_BY_NAME[name]) { toast('Текущий источник не предоставляет статус для этого региона.'); return; }
  favorites = favorites.includes(name) ? favorites.filter(x=>x!==name) : [...favorites,name];
  saveAll(); syncNativeSubscriptions(); startFeedPolling(); pollFeed(false);
  renderFavorites();renderFavoritePreview();renderRegionGrid();toast(favorites.includes(name)?'Регион добавлен в избранное':'Регион удалён из избранного');
}
function renderMap() {
  const mapHost = document.getElementById('map');
  if (!mapHost) return;
  if (!window.L) {
    if (!mapHost.dataset.mapFallback) {
      mapHost.textContent = 'Карта временно недоступна. Проверьте подключение к интернету; региональные статусы остаются доступны в списке ниже.';
      mapHost.dataset.mapFallback = '1';
    }
    updateMapSourceMeta();
    return;
  }

  if (!map) {
    mapHost.replaceChildren();
    map = window.L.map(mapHost, {
      zoomControl: true,
      scrollWheelZoom: false,
      doubleClickZoom: true,
      touchZoom: true,
      preferCanvas: true,
      minZoom: 2,
      maxZoom: 19,
      worldCopyJump: true
    }).setView([56, 95], 3);

    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      minZoom: 0,
      maxZoom: 19,
      updateWhenIdle: true,
      keepBuffer: 2,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
    }).addTo(map);

    regionMarkersLayer = window.L.layerGroup().addTo(map);
    map.on('popupopen', () => {
      const selected = document.getElementById('mapSelectedInfo');
      if (selected) selected.textContent = 'Открыта карточка выбранного региона. Метка показывает административный центр, а не место угрозы.';
    });
    const bounds = window.L.latLngBounds(REGIONS.map(region => [region.lat, region.lng]));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 5, animate: false });
    mapHost.dataset.mapFallback = '';
  }

  if (regionMarkersLayer) regionMarkersLayer.clearLayers();
  regionMarkerIndex.clear();

  REGIONS.forEach(region => {
    const state = regionState(region.name);
    const color = state.state === 'alert' ? '#dc4d59'
      : state.state === 'unconfirmed' ? '#d99a32'
      : state.state === 'clear' ? '#16845a'
      : state.state === 'stale' ? '#788898' : '#54728f';

    const marker = window.L.circleMarker([region.lat, region.lng], {
      radius: state.state === 'alert' || state.state === 'unconfirmed' ? 8 : 6,
      color: '#ffffff',
      weight: 1.5,
      opacity: 0.95,
      fillColor: color,
      fillOpacity: 0.9,
      bubblingMouseEvents: false
    });

    marker.bindTooltip(region.name, { direction: 'top', offset: [0, -7], opacity: 0.95 });
    const popup = createEl('div', 'map-popup');
    popup.append(
      createEl('strong', '', region.name),
      createEl('p', '', state.text),
      createEl('small', '', state.event
        ? 'Источник: ' + state.event.source + ' · ' + fmtDate(state.event.publishedAt)
        : 'В загруженной ленте нет сообщения по этому региону.')
    );
    popup.append(createEl('small', '', 'Координата — ориентир административного центра. Она не обозначает место обнаружения, запуска или движения объекта.'));
    if (state.event && state.event.url) {
      const link = createEl('a', '', 'Открыть исходную публикацию ↗');
      link.href = state.event.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      popup.append(link);
    }
    marker.bindPopup(popup, { maxWidth: 290, minWidth: 190 });
    marker.addTo(regionMarkersLayer);
    regionMarkerIndex.set(region.name, marker);
    marker.on('click', () => {
      const selected = document.getElementById('mapSelectedInfo');
      if (selected) selected.textContent = region.name + ' · ' + state.text + ' · административный центр, не место угрозы.';
    });
  });

  if (map) requestAnimationFrame(() => map.invalidateSize({ pan: false }));
  updateMapSourceMeta();
}

function updateMapSourceMeta() {
  const freshness = document.getElementById('sourceFreshness');
  const channels = document.getElementById('sourceChannels');
  const stream = document.getElementById('streamStatus');
  if (freshness) {
    if (!sourceSummary.updatedAt) {
      freshness.textContent = settings.feedLastSuccess
        ? 'Последний успешный ответ: ' + fmtDate(settings.feedLastSuccess)
        : 'Ожидание первого ответа от ленты';
    } else {
      const time = toDate(sourceSummary.updatedAt).getTime();
      const age = Date.now() - time;
      const fresh = feedState !== 'error' && Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= 5 * 60 * 1000;
      freshness.textContent = (fresh ? 'Данные обновлены: ' : 'Нет свежего обновления: ') + fmtDate(sourceSummary.updatedAt);
    }
  }
  if (channels) {
    const relayList = sourceSummary.relayNames.slice(0, 5).join(', ');
    const officialList = sourceSummary.officialNames.slice(0, 5).join(', ');
    channels.textContent = 'По данным одного агрегатора: ' + sourceSummary.relayCount + ' ретрансляторов · ' +
      sourceSummary.officialCount + ' официальных каналов в справочнике' +
      (sourceSummary.officialCount ? ', из них сейчас определяют статус: ' + sourceSummary.officialDeciding : '') +
      (relayList ? '. Ретрансляторы: ' + relayList : '') +
      (officialList ? '. Официальные каналы: ' + officialList : '');
    channels.title = channels.textContent;
  }
  if (stream) {
    stream.textContent = streamAvailable
      ? 'Поток изменений подключён'
      : (streamConnection ? 'Поток переподключается · резервный опрос' : 'Резервный опрос ленты');
  }
}

function focusMapRegion() {
  const input = document.getElementById('mapRegionSearch');
  const query = input ? input.value.trim().toLocaleLowerCase('ru') : '';
  if (!query) { toast('Введите название региона.'); return; }
  const region = REGIONS.find(item => item.name.toLocaleLowerCase('ru') === query) ||
    REGIONS.find(item => item.name.toLocaleLowerCase('ru').includes(query));
  if (!region) { toast('Регион не найден.'); return; }
  if (!map) renderMap();
  if (!map) { toast('Карта пока недоступна.'); return; }
  map.setView([region.lat, region.lng], Math.max(map.getZoom(), 7), { animate: true });
  const marker = regionMarkerIndex.get(region.name);
  if (marker) marker.openPopup();
  const selected = document.getElementById('mapSelectedInfo');
  if (selected) selected.textContent = region.name + ' · ' + regionState(region.name).text + ' · административный центр, не место угрозы.';
}

function toggleMapExpanded() {
  const panel = document.querySelector('.map-panel');
  const button = document.getElementById('mapExpandBtn');
  if (!panel) return;
  const expanded = panel.classList.toggle('map-expanded');
  document.body.classList.toggle('map-expanded-open', expanded);
  if (button) {
    button.textContent = expanded ? 'Свернуть карту' : 'Развернуть карту';
    button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }
  requestAnimationFrame(() => { if (map) map.invalidateSize({ pan: false }); });
}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderAll() { renderMetrics();renderRecentFeed();renderAllEvents();renderRegionGrid();renderFavorites();renderFavoritePreview();renderHistory();renderMap();renderShelters(); }
function setView(view) {
  document.querySelectorAll('.content-view').forEach(el=>el.classList.toggle('active-view',el.id===`view-${view}`));
  document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
  const labels={overview:'ОБЗОР',events:'ЛЕНТА СОБЫТИЙ',regions:'РЕГИОНЫ',history:'ИСТОРИЯ',favorites:'ИЗБРАННОЕ',shelters:'УКРЫТИЯ',guides:'ПАМЯТКИ',report:'СООБЩИТЬ / 112',settings:'НАСТРОЙКИ'};
  document.getElementById('breadcrumbCurrent').textContent=labels[view]||'ОБЗОР';
  document.getElementById('sidebar').classList.remove('open');
  if(view!=='shelters'){stopShelterCompass();shelterBearingTarget=null;updateShelterCompassUI(null);}
  if(view==='overview'){renderMap();requestAnimationFrame(()=>{if(map)map.invalidateSize({pan:false});});}
  if(view==='shelters')requestAnimationFrame(renderShelterMap);
}
function openImport(){document.getElementById('importError').textContent='';document.getElementById('importModal').hidden=false;}
function closeImport(){document.getElementById('importModal').hidden=true;}
function importFile(file) {
  const reader=new FileReader();
  reader.onerror=()=>{document.getElementById('importError').textContent='Не удалось прочитать файл.';};
  reader.onload=()=>{
    try {
      const parsed=JSON.parse(reader.result);const incoming=validateImport(parsed);
      const existing=new Map(events.map(e=>[e.id,e]));incoming.forEach(e=>existing.set(e.id,e));
      events=[...existing.values()].sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt)).slice(0,5000);
      if(!Array.isArray(parsed) && parsed && typeof parsed==='object'){
        if(Array.isArray(parsed.favorites)) favorites=parsed.favorites.filter(name=>REGIONS.some(r=>r.name===name)).slice(0,REGIONS.length);
        if(parsed.settings && typeof parsed.settings==='object'){
          settings.favoritesOnly=Boolean(parsed.settings.favoritesOnly);
          settings.soundEnabled=Boolean(parsed.settings.soundEnabled);
          settings.voiceEnabled=Boolean(parsed.settings.voiceEnabled);
          settings.keepAwake=Boolean(parsed.settings.keepAwake);
          if(typeof parsed.settings.feedUrl==='string'){
            try{const u=new URL(parsed.settings.feedUrl,location.href);settings.feedUrl=['https:','http:'].includes(u.protocol)&&!(location.protocol==='https:'&&u.protocol!=='https:')?parsed.settings.feedUrl:'';}catch(_){settings.feedUrl='';}
          }
        }
      }
      saveAll();syncNativeSubscriptions();closeImport();renderAll();
      document.getElementById('favoritesOnly').checked=!!settings.favoritesOnly;
      document.getElementById('soundEnabled').checked=!!settings.soundEnabled;
      document.getElementById('voiceEnabled').checked=!!settings.voiceEnabled;
      document.getElementById('keepAwake').checked=!!settings.keepAwake;
      updateVoiceState(settings.voiceEnabled?'Озвучивание включено':'Озвучивание выключено');
      syncWakeLock();
      document.getElementById('feedUrlInput').value=settings.feedUrl||'';
      if(feedTimer)clearTimeout(feedTimer);feedTimer=null;closeLiveStream();if(settings.feedUrl){pollFeed(false);startFeedPolling();}
      toast(`Импортировано сообщений: ${incoming.length}`);notifyForNewEvents(incoming);
    } catch(err) {document.getElementById('importError').textContent=safeText(err.message,260);}
  };
  reader.readAsText(file,'utf-8');
}
function downloadJSON(filename, data) {
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function downloadExample(){
  const example=[{id:'sample-001',region:'Московская область',type:'info',trust:'unconfirmed',source:'Демонстрационный источник (не подключён)',publishedAt:new Date().toISOString(),updatedAt:new Date().toISOString(),status:'info',text:'ДЕМОНСТРАЦИОННАЯ ЗАПИСЬ. Это не реальное предупреждение и не должно использоваться для оценки обстановки.',url:''}];
  downloadJSON('skywatch-example.json',example);
}
function updatePermissionState(){
  const label=document.getElementById('permissionState');
  const btn=document.getElementById('permissionBtn');
  const setState=(allowed, supported=true)=>{
    label.textContent=!supported?'Системные уведомления недоступны':allowed?'Уведомления разрешены':'Разрешение не запрошено или запрещено';
    btn.textContent=allowed?'Разрешено':supported?'Разрешить':'Недоступно';
    btn.disabled=allowed||!supported;
  };
  if(window.SkyWatchNative && typeof window.SkyWatchNative.hasPermission==='function'){
    setState(!!window.SkyWatchNative.hasPermission()); return;
  }
  if(!('Notification' in window)){setState(false,false);return;}
  setState(Notification.permission==='granted');
  if(Notification.permission==='denied') label.textContent='Уведомления запрещены в настройках браузера';
}
async function requestNotifications(){
  try{
    if(window.SkyWatchNative && typeof window.SkyWatchNative.requestPermission==='function'){
      window.SkyWatchNative.requestPermission();
      toast('Запрос системного разрешения отправлен');
      setTimeout(updatePermissionState,700);
      return;
    }
    if(!('Notification' in window)){toast('Уведомления не поддерживаются этим браузером');return;}
    const permission=await Notification.requestPermission();
    updatePermissionState();
    toast(permission==='granted'?'Системные уведомления разрешены':'Разрешение на уведомления не получено');
  }catch(_){toast('Не удалось запросить разрешение');}
}
function notifyForNewEvents(incoming){
  const fresh=incoming.filter(e=>!previousEventIds.has(e.id));
  const announce=[];
  fresh.forEach(e=>{
    previousEventIds.add(e.id);
    if(settings.favoritesOnly&&!favorites.includes(e.region))return;
    if(e.status!=='active' || !isEventFresh(e))return;
    announce.push(e);
    const title=`SkyWatch · ${e.region}`;
    const body=`${e.trust==='official'?'Источник помечен как официальный':'Источник не подтверждён'}: ${eventTypeLabel(e.type)}. ${e.text.slice(0,110)}`;
    try{
      if(window.SkyWatchNative && typeof window.SkyWatchNative.showNotification==='function') window.SkyWatchNative.showNotification(title,body);
      else if('Notification' in window && Notification.permission==='granted') new Notification(title,{body,tag:e.id,icon:'./assets/icon-192.svg'});
    }catch(_){}
    if(settings.soundEnabled)playTone();
  });
  speakNewEvents(announce);
}
function speakNewEvents(items){
  if(!settings.voiceEnabled || !items.length || document.hidden) return;
  if(!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
    updateVoiceState('Озвучивание не поддерживается этим устройством');
    return;
  }
  const lines=items.slice(0,3).map(item=>item.region+': '+eventTypeLabel(item.type));
  const extra=items.length>3 ? '. И ещё '+(items.length-3)+' новых сообщений.' : '';
  try{
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance('SkyWatch. Новые сообщения. '+lines.join('. ')+extra+'. Проверьте официальные оповещения.');
    utterance.lang='ru-RU';
    utterance.rate=1;
    utterance.pitch=1;
    utterance.onend=()=>updateVoiceState('Озвучивание включено');
    utterance.onerror=()=>updateVoiceState('Озвучивание недоступно или запрещено системой');
    window.speechSynthesis.speak(utterance);
  }catch(_){updateVoiceState('Озвучивание недоступно');}
}
function updateVoiceState(message){
  const node=document.getElementById('voiceState');
  if(node)node.textContent=message;
}
async function setWakeLock(enabled){
  settings.keepAwake=!!enabled;
  saveAll();
  const box=document.getElementById('keepAwake');
  if(box)box.checked=settings.keepAwake;
  await syncWakeLock();
}
async function syncWakeLock(){
  const state=document.getElementById('wakeLockState');
  if(!settings.keepAwake || document.hidden){
    if(wakeLockSentinel){try{await wakeLockSentinel.release();}catch(_){}wakeLockSentinel=null;}
    if(state)state.textContent=settings.keepAwake?'Пауза, пока приложение не на экране':'Экран гаснет по настройкам устройства';
    return;
  }
  if(!navigator.wakeLock || typeof navigator.wakeLock.request!=='function'){
    if(state)state.textContent='Удержание экрана не поддерживается этим устройством';
    return;
  }
  try{
    if(wakeLockSentinel && !wakeLockSentinel.released)return;
    wakeLockSentinel=await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release',()=>{wakeLockSentinel=null;if(state&&settings.keepAwake)state.textContent='Экранное удержание остановлено системой';});
    if(state)state.textContent='Экран остаётся включённым, пока приложение активно';
  }catch(_){
    if(state)state.textContent='Устройство не разрешило удерживать экран';
  }
}
function playTone(){try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const osc=ctx.createOscillator();const gain=ctx.createGain();osc.type='sine';osc.frequency.value=740;gain.gain.value=.035;osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.16);osc.onended=()=>ctx.close();}catch(_){}}
function updateConnectionStatus(state, detail='') {
  feedState=state;
  const titles={disconnected:'Источник не подключён',checking:'Проверяем ленту предупреждений',connected:'Агрегатор доступен',empty:'Лента доступна · активных сообщений нет',error:'Нет актуальной связи'};
  const descriptions={disconnected:'Оперативные данные недоступны',checking:'Запрос к публичному агрегатору',connected:'Получены региональные статусы. Источник независимый, не МЧС.',empty:'Лента доступна, активных записей не передано. Это не подтверждает безопасность.',error:detail||'Нет свежих данных; проверяйте официальные каналы'};
  const topText=document.getElementById('topStatusText'); if(topText)topText.textContent=state==='connected'?'АГРЕГАТОР ДОСТУПЕН':state==='empty'?'НЕТ АКТИВНЫХ ЗАПИСЕЙ В ЛЕНТЕ':state==='checking'?'ПРОВЕРКА ЛЕНТЫ':state==='error'?'НЕТ АКТУАЛЬНОЙ СВЯЗИ':'ИСТОЧНИК НЕ ПОДКЛЮЧЁН';
  const topDot=document.getElementById('topStatusDot');if(topDot)topDot.className=`status-pulse ${state==='connected'?'connected':state==='error'?'error':''}`;
  const sideTitle=document.getElementById('sidebarSourceTitle');if(sideTitle)sideTitle.textContent=titles[state]||titles.disconnected;
  const sideDesc=document.getElementById('sidebarSourceDesc');if(sideDesc)sideDesc.textContent=descriptions[state]||descriptions.disconnected;
  const sideDot=document.getElementById('sidebarStatusDot');if(sideDot)sideDot.className=`health-dot ${state==='connected'?'connected':state==='error'?'error':''}`;
  const st=document.getElementById('settingsSourceTitle');if(st)st.textContent=titles[state]||titles.disconnected;
  const sd=document.getElementById('settingsSourceDesc');if(sd)sd.textContent=descriptions[state]||descriptions.disconnected;
  const metric=document.getElementById('metricSources');if(metric)metric.textContent=state==='connected'?'Подключен':state==='empty'?'Файл пуст':state==='error'?'Ошибка связи':'Нет связи';
}
function normalizeAlertSnapshot(data) {
  const rows = [];
  const updatedAt = data.updated || new Date().toISOString();
  const active = data.active && typeof data.active === 'object' ? data.active : {};
  Object.entries(active).forEach(([code, item]) => {
    const region = REGION_NAMES_BY_CODE[code];
    if (!region || !item || typeof item !== 'object') return;
    const truth = value => value === true || value === 1 || value === '1' || value === 'true';
    const uav = truth(item.uav);
    const missile = truth(item.missile);
    const air = truth(item.aviation) || truth(item.air_raid);
    if (!uav && !missile && !air) return;
    const type = uav && missile ? 'both' : missile ? 'missile' : uav ? 'uav' : 'air';
    const officialInfo = data.official_sources && typeof data.official_sources === 'object'
      ? data.official_sources[code] : null;
    const relayNames = Array.isArray(item.by)
      ? item.by.slice(0, 5).map(name => safeText(name, 48)).filter(Boolean).join(', ')
      : '';
    const source = item.source === 'official'
      ? 'Официальный региональный канал' + (officialInfo && officialInfo.channel ? ': ' + safeText(officialInfo.channel, 80) : '') + ' (по данным агрегатора)'
      : 'Ретранслятор' + (relayNames ? ': ' + relayNames : '') + ' (по данным агрегатора)';
    const officialNote = officialInfo && officialInfo.status === 'silent'
      ? 'Официальный канал не публиковал сообщение о режиме более 24 часов; текущий статус определяют ретрансляторы.'
      : officialInfo && officialInfo.status === 'unreachable'
        ? 'Официальный канал недоступен агрегатору; статус передан ретрансляторами.'
        : officialInfo && officialInfo.status === 'deciding'
          ? 'Агрегатор сообщает, что официальный канал сейчас определяет региональный статус.'
          : '';
    const details = [
      uav ? 'Объявлена опасность БПЛА' : '',
      missile ? 'Объявлена ракетная опасность' : '',
      air ? 'Объявлена авиационная опасность' : '',
      officialNote,
      item.stale === true ? 'Агрегатор помечает данные как устаревшие; перепроверьте статус официально.' : ''
    ].filter(Boolean).join('. ');
    const publishedAt = item.last || item.since || updatedAt;
    rows.push(normalizeEvent({
      id: `live-${code}-${type}-${item.since || publishedAt}`,
      region, source, text: details || 'Региональный статус передан агрегатором.',
      type, status: 'active', trust: item.source === 'official' ? 'official' : 'unconfirmed',
      publishedAt, updatedAt, url: item.source_url || (officialInfo && officialInfo.url) || 'https://pulse.errata.page/ru/alerts/',
      stale: item.stale === true, origin: 'feed'
    }, rows.length));
  });
  const cleared = data.cleared && typeof data.cleared === 'object' ? data.cleared : {};
  Object.entries(cleared).forEach(([code, timestamp]) => {
    const region = REGION_NAMES_BY_CODE[code];
    if (!region || !timestamp) return;
    rows.push(normalizeEvent({
      id: `live-${code}-clear-${timestamp}`,
      region, source: 'Агрегатор публичных сообщений',
      text: 'В ленте отмечен отбой. Сверьте его с официальным сообщением региона.',
      type: 'cancelled', status: 'cancelled', trust: 'unconfirmed',
      publishedAt: timestamp, updatedAt, url: 'https://pulse.errata.page/ru/alerts/',
      origin: 'feed'
    }, rows.length));
  });
  return rows.sort((a,b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}
async function pollFeed(showToast=false) {
  if (feedPolling) return;
  if (!settings.feedUrl) {
    updateConnectionStatus('disconnected');
    if (showToast) toast('Адрес JSON-ленты не задан.');
    return;
  }

  let url;
  try {
    url = new URL(settings.feedUrl, location.href);
    if (!['https:','http:'].includes(url.protocol)) throw new Error('Поддерживаются только HTTP/HTTPS адреса.');
    if (location.protocol === 'https:' && url.protocol !== 'https:') throw new Error('На HTTPS-сайте лента должна также использовать HTTPS.');
  } catch (err) {
    updateConnectionStatus('error', err.message);
    if (showToast) toast(err.message);
    return;
  }

  if (settings.feedUrl === DEFAULT_FEED_URL && settings.favoritesOnly && favorites.length) {
    const selectedCodes = favorites.map(name => REGION_CODE_BY_NAME[name]).filter(Boolean);
    if (selectedCodes.length) url.searchParams.set('region', [...new Set(selectedCodes)].join(','));
  }

  feedPolling = true;
  let timeoutId = null;
  let controller = null;
  try {
    updateConnectionStatus('checking');
    if (typeof AbortController !== 'undefined') {
      controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 15000);
    }
    const response = await fetch(url.href, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
      ...(controller ? { signal: controller.signal } : {})
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const parsed = await response.json();
    const isAggregator = parsed && parsed.active && typeof parsed.active === 'object';
    const incoming = isAggregator
      ? normalizeAlertSnapshot(parsed)
      : validateImport(parsed).map(e => ({ ...e, origin: 'feed' }));

    if (isAggregator) {
      const relayNames = Array.isArray(parsed.sources)
        ? [...new Set(parsed.sources.map(name => safeText(name, 80).trim()).filter(Boolean))]
        : [];
      const officialEntries = parsed.official_sources && typeof parsed.official_sources === 'object'
        ? Object.values(parsed.official_sources).filter(item => item && typeof item === 'object')
        : [];
      const officialNames = [...new Set(officialEntries.map(item => safeText(item.channel || '', 80).trim()).filter(Boolean))];
      sourceSummary = {
        relayCount: relayNames.length,
        officialCount: officialNames.length,
        officialDeciding: officialEntries.filter(item => item.status === 'deciding').length,
        updatedAt: parsed.updated || null,
        relayNames,
        officialNames
      };
    } else {
      sourceSummary = { relayCount: 0, officialCount: 0, officialDeciding: 0, updatedAt: null, relayNames: [], officialNames: [] };
    }

    const parsedUpdated = parsed && parsed.updated ? toDate(parsed.updated).getTime() : NaN;
    const updatedAge = Date.now() - parsedUpdated;
    const feedFresh = !isAggregator ||
      (Number.isFinite(parsedUpdated) && updatedAge >= -5 * 60 * 1000 && updatedAge <= 5 * 60 * 1000);
    const safeIncoming = feedFresh ? incoming : incoming.map(event => ({ ...event, stale: true }));
    const fresh = safeIncoming.filter(event => !previousEventIds.has(event.id));

    events = [
      ...events.filter(event => event.origin !== 'feed'),
      ...safeIncoming
    ].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)).slice(0, 5000);

    settings.feedLastSuccess = new Date().toISOString();
    settings.liveUpdatedAt = parsed && parsed.updated ? parsed.updated : settings.liveUpdatedAt || null;
    saveAll();
    if (feedFresh) notifyForNewEvents(fresh);
    previousEventIds = new Set(events.map(event => event.id));

    updateConnectionStatus(
      !feedFresh ? 'error' : (incoming.length ? 'connected' : 'empty'),
      !feedFresh ? 'Нет подтверждения свежести агрегатора. Текущий статус неизвестен; проверьте официальные каналы.' : ''
    );
    renderAll();
    updateMapSourceMeta();
    if (showToast) toast('Лента обновлена. Получено записей: ' + incoming.length);
  } catch (err) {
    // A failed refresh must not leave the previous feed snapshot looking live.
    events = events.map(event => event.origin === 'feed' ? { ...event, stale: true } : event);
    saveAll();
    updateConnectionStatus('error', 'Нет свежего ответа от источника. Прежние записи помечены устаревшими. ' + safeText(err.message, 90));
    renderAll();
    updateMapSourceMeta();
    if (showToast) toast('Нет свежего ответа от ленты. Прежние данные отмечены как устаревшие.');
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    feedPolling = false;
  }
}
function configureFeed() {
  const input=document.getElementById('feedUrlInput');
  const value=input.value.trim();
  if(value){try{const u=new URL(value,location.href);if(!['https:','http:'].includes(u.protocol))throw new Error();if(location.protocol==='https:'&&u.protocol!=='https:')throw new Error();}catch(_){toast('Укажите корректный HTTPS-адрес или относительный путь к JSON-файлу.');return;}}
  settings.feedUrl=value;saveAll();
  if(feedTimer)clearTimeout(feedTimer);
  closeLiveStream();
  if(settings.feedUrl){pollFeed(true);startFeedPolling();} else pollFeed(true);
}
function refreshData(){pollFeed(true);}
function initInstallPrompt(){}
function initEvents(){
  document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.view)));
  document.querySelectorAll('[data-goto]').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.goto)));
  document.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{currentFeedFilter=btn.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===btn));renderRecentFeed();}));
  document.getElementById('mobileMenu').addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));
  document.getElementById('connectBtn').addEventListener('click',openImport);
  document.getElementById('eventsImportBtn').addEventListener('click',openImport);
  document.getElementById('settingsImportBtn').addEventListener('click',openImport);
  document.getElementById('closeImport').addEventListener('click',closeImport);
  document.getElementById('importModal').addEventListener('click',e=>{if(e.target.id==='importModal')closeImport();});
  document.getElementById('chooseFile').addEventListener('click',()=>document.getElementById('jsonFile').click());
  document.getElementById('jsonFile').addEventListener('change',e=>{if(e.target.files[0])importFile(e.target.files[0]);e.target.value='';});
  document.getElementById('downloadExample').addEventListener('click',downloadExample);
  document.getElementById('refreshBtn').addEventListener('click',refreshData);
  const mapSuggestions=document.getElementById('mapRegionSuggestions');
  if(mapSuggestions){REGIONS.forEach(region=>{const option=document.createElement('option');option.value=region.name;mapSuggestions.append(option);});}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.map-panel.map-expanded'))toggleMapExpanded();});
  document.getElementById('mapGoToRegion').addEventListener('click',focusMapRegion);
  document.getElementById('mapRegionSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();focusMapRegion();}});
  document.getElementById('mapExpandBtn').addEventListener('click',toggleMapExpanded);
  document.getElementById('mapHomeBtn').addEventListener('click',()=>{if(map){const bounds=window.L.latLngBounds(REGIONS.map(region=>[region.lat,region.lng]));if(bounds.isValid())map.fitBounds(bounds,{padding:[24,24],maxZoom:5});}});
  document.getElementById('notifyBtn').addEventListener('click',requestNotifications);
  document.getElementById('permissionBtn').addEventListener('click',requestNotifications);
  document.getElementById('eventSearch').addEventListener('input',()=>renderAllEvents(false));
  document.getElementById('eventTypeFilter').addEventListener('change',()=>renderAllEvents(false));
  document.getElementById('eventTrustFilter').addEventListener('change',()=>renderAllEvents(false));
  document.getElementById('regionSearch').addEventListener('input',renderRegionGrid);
  document.getElementById('regionSort').addEventListener('change',renderRegionGrid);
  document.getElementById('favoriteSearch').addEventListener('input',renderFavorites);
  document.getElementById('favoritesOnly').checked=!!settings.favoritesOnly;
  document.getElementById('soundEnabled').checked=!!settings.soundEnabled;
  document.getElementById('voiceEnabled').checked=!!settings.voiceEnabled;
  document.getElementById('keepAwake').checked=!!settings.keepAwake;
  updateVoiceState(settings.voiceEnabled?'Озвучивание включено':'Озвучивание выключено');
  document.getElementById('feedUrlInput').value=settings.feedUrl||'';
  document.getElementById('saveFeedUrl').addEventListener('click',configureFeed);
  document.getElementById('favoritesOnly').addEventListener('change',e=>{settings.favoritesOnly=e.target.checked;saveAll();});
  document.getElementById('soundEnabled').addEventListener('change',e=>{settings.soundEnabled=e.target.checked;saveAll();});
  document.getElementById('voiceEnabled').addEventListener('change',e=>{settings.voiceEnabled=!!e.target.checked;saveAll();updateVoiceState(settings.voiceEnabled?'Озвучивание включено':'Озвучивание выключено');if(!settings.voiceEnabled&&'speechSynthesis' in window)window.speechSynthesis.cancel();});
  document.getElementById('keepAwake').addEventListener('change',e=>{setWakeLock(e.target.checked);});
  document.getElementById('exportBtn').addEventListener('click',exportAll);
  document.getElementById('settingsExportBtn').addEventListener('click',exportAll);
  document.getElementById('clearBtn').addEventListener('click',()=>{if(confirm('Удалить все импортированные события на этом устройстве?')){events=[];previousEventIds.clear();saveAll();renderAll();toast('Локальные события удалены');}});
  document.getElementById('shelterImportBtn').addEventListener('click',()=>document.getElementById('shelterFile').click());
  document.getElementById('shelterCompassBtn').addEventListener('click',startShelterCompass);
  document.getElementById('shelterFile').addEventListener('change',e=>{if(e.target.files[0])importShelterFile(e.target.files[0]);e.target.value='';});
  document.getElementById('prepareReport').addEventListener('click',prepareReport);
}
function shelterStableId(name, lat, lng) {
  return `shelter-${String(name).toLowerCase().trim()}-${Number(lat).toFixed(5)}-${Number(lng).toFixed(5)}`;
}
let shelterMapInstance = null;
let shelterLayer = null;
function renderShelterMap() {
  const host = document.getElementById('shelterMap');
  if (!host) return;
  if (!window.L) {
    host.textContent = 'Картографическая библиотека или интернет недоступны. Сохранённый список укрытий остаётся ниже.';
    return;
  }
  if (!shelters.length) {
    host.textContent = 'Список укрытий ещё не импортирован.';
    return;
  }
  if (!shelterMapInstance) {
    shelterMapInstance = window.L.map(host, {scrollWheelZoom:false}).setView([55.75,37.62],5);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
    }).addTo(shelterMapInstance);
  }
  shelterMapInstance.invalidateSize();
  if (shelterLayer) shelterLayer.remove();
  const markers = shelters.map(item => {
    const popup = document.createElement('div');
    const title = createEl('strong','',item.name);
    const address = createEl('p','',item.address || 'Адрес не указан');
    const route = createEl('a','','Пеший маршрут ↗');
    route.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(item.lat+','+item.lng)}&travelmode=walking`;
    route.target = '_blank'; route.rel='noopener noreferrer'; route.referrerPolicy='no-referrer';
    popup.append(title,address,route);
    return window.L.marker([item.lat,item.lng]).bindPopup(popup);
  });
  shelterLayer = window.L.layerGroup(markers).addTo(shelterMapInstance);
  if (markers.length === 1) shelterMapInstance.setView([shelters[0].lat,shelters[0].lng],15);
  else shelterMapInstance.fitBounds(shelterLayer.getBounds().pad(0.14),{maxZoom:15});
}
function distanceAndBearing(fromLat, fromLng, toLat, toLng) {
  const rad = value => value * Math.PI / 180;
  const lat1 = rad(fromLat), lat2 = rad(toLat);
  const deltaLat = rad(toLat - fromLat), deltaLng = rad(toLng - fromLng);
  const a = Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  const distance = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  const y = Math.sin(deltaLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  return { distance, bearing };
}

function compassDirection(degrees) {
  return ['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(degrees / 45) % 8];
}

function updateShelterCompassUI(result) {
  const panel = document.getElementById('shelterCompassResult');
  const arrow = document.getElementById('shelterCompassArrow');
  const name = document.getElementById('shelterCompassName');
  const detail = document.getElementById('shelterCompassDetail');
  const button = document.getElementById('shelterCompassBtn');
  if (!panel || !arrow || !name || !detail) return;
  if (!result) {
    panel.hidden = true;
    if (button) button.disabled = shelters.length === 0;
    return;
  }
  panel.hidden = false;
  if (button) button.disabled = false;
  name.textContent = result.shelter.name;
  const dist = result.distance < 1000
    ? Math.round(result.distance) + ' м'
    : (result.distance / 1000).toFixed(2).replace('.', ',') + ' км';
  const accuracyLabel = Number.isFinite(result.accuracy) ? Math.round(result.accuracy) + ' м' : 'неизвестна';
  detail.textContent = 'По прямой: ' + dist + ' · азимут от севера: ' +
    Math.round(result.bearing) + '° (' + compassDirection(result.bearing) + '). ' +
    'Точность геопозиции: около ' + accuracyLabel + '. ' +
    (compassHeading === null
      ? 'Компас устройства недоступен: ориентируйтесь по азимуту от севера.'
      : 'Стрелка учитывает поворот телефона.');
  arrow.style.transform = 'rotate(' + ((result.bearing - (compassHeading || 0) + 360) % 360) + 'deg)';
  arrow.setAttribute('aria-label', 'Направление ' + Math.round(result.bearing) + ' градусов от севера');
}

function updateCompassArrow() {
  const arrow = document.getElementById('shelterCompassArrow');
  if (!arrow || !shelterBearingTarget) return;
  const relative = (shelterBearingTarget.bearing - (compassHeading || 0) + 360) % 360;
  arrow.style.transform = 'rotate(' + relative + 'deg)';
  const detail = document.getElementById('shelterCompassDetail');
  if (detail && compassHeading !== null) {
    detail.textContent = detail.textContent.replace('Компас устройства недоступен: ориентируйтесь по азимуту от севера.', 'Компас устройства активен: стрелка поворачивается вместе с телефоном.');
  }
}

function handleDeviceOrientation(event) {
  let heading = null;
  if (Number.isFinite(event.webkitCompassHeading)) {
    heading = event.webkitCompassHeading;
  } else if (event.absolute === true && Number.isFinite(event.alpha)) {
    heading = (360 - event.alpha + 360) % 360;
  }
  if (heading === null) return;
  compassHeading = heading;
  updateCompassArrow();
}

async function startShelterCompass() {
  const status = document.getElementById('shelterCompassStatus');
  const button = document.getElementById('shelterCompassBtn');
  if (!shelters.length) {
    if (status) status.textContent = 'Сначала импортируйте официальный GeoJSON со списком укрытий.';
    return;
  }
  if (!navigator.geolocation || !window.isSecureContext) {
    if (status) status.textContent = 'Геопозиция недоступна. Откройте SkyWatch через HTTPS или используйте устройство с поддержкой геолокации.';
    return;
  }
  if (button) button.disabled = true;
  if (status) status.textContent = 'Запрашивается одноразовая геопозиция. Координаты останутся на этом устройстве.';
  try {
    if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      const permission = await window.DeviceOrientationEvent.requestPermission();
      if (permission !== 'granted') compassHeading = null;
    }
  } catch (_) {
    compassHeading = null;
  }
  try {
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        maximumAge: 60000,
        timeout: 30000
      });
    });
    const origin = position.coords;
    let nearest = null;
    for (const shelter of shelters) {
      const measure = distanceAndBearing(origin.latitude, origin.longitude, shelter.lat, shelter.lng);
      if (!nearest || measure.distance < nearest.distance) {
        nearest = { shelter, distance: measure.distance, bearing: measure.bearing, accuracy: Number.isFinite(origin.accuracy) ? origin.accuracy : null };
      }
    }
    if (!nearest) throw new Error('В локальном списке нет корректных координат укрытий.');
    shelterBearingTarget = nearest;
    updateShelterCompassUI(nearest);
    if (status) status.textContent = 'Геопозиция использована только для локального расчёта. Ничего не отправлялось и не сохранялось.';
    startCompassOrientation();
  } catch (error) {
    let message = 'Не удалось определить геопозицию.';
    if (error && typeof error.code === 'number') {
      if (error.code === 1) message = 'Доступ к геопозиции запрещён. Разрешите местоположение только при использовании SkyWatch.';
      else if (error.code === 2) message = 'Устройство не смогло определить местоположение. На открытом месте GPS может работать лучше; интернет для спутникового GPS не обязателен.';
      else if (error.code === 3) message = 'Истекло время ожидания геопозиции. Попробуйте ещё раз.';
    } else if (error && error.message) {
      message = safeText(error.message, 180);
    }
    if (status) status.textContent = message;
  } finally {
    if (button) button.disabled = false;
  }
}

function startCompassOrientation() {
  if (!('DeviceOrientationEvent' in window) || compassListener) {
    if (!('DeviceOrientationEvent' in window)) {
      const detail = document.getElementById('shelterCompassDetail');
      if (detail) detail.textContent += ' Датчик компаса не поддерживается; направление указано относительно севера.';
    }
    return;
  }
  compassListener = handleDeviceOrientation;
  compassOrientationEvent = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  window.addEventListener(compassOrientationEvent, compassListener, true);
}

function stopShelterCompass() {
  if (compassListener && compassOrientationEvent) {
    window.removeEventListener(compassOrientationEvent, compassListener, true);
  }
  compassListener = null;
  compassOrientationEvent = null;
  compassHeading = null;
}

function renderShelters() {
  const compassButton = document.getElementById('shelterCompassBtn');
  if (compassButton) compassButton.disabled = shelters.length === 0;
  const host = document.getElementById('shelterList');
  if (!host) return;
  host.replaceChildren();
  if (!shelters.length) {
    updateShelterCompassUI(null);
    const empty = createEl('div','empty-state');
    empty.append(createEl('strong','','Список укрытий не загружен'), createEl('p','','Импортируйте только адреса из официального списка местных властей. Приложение не создаёт фиктивные точки.'));
    host.append(empty);
    const mapHost=document.getElementById('shelterMap');
    if(mapHost)mapHost.textContent='Список укрытий ещё не импортирован.';
    return;
  }
  updateShelterCompassUI(shelterBearingTarget);
  shelters.forEach(item => {
    const card = createEl('article','shelter-card');
    card.append(createEl('h3','',item.name),createEl('p','',item.address || 'Адрес не указан'));
    card.append(createEl('small','',`Импортировано локально · источник: ${item.source || 'не указан'} · SkyWatch не проверял точку`));
    const link = createEl('a','shelter-route','Открыть маршрут в картах ↗');
    link.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(item.lat+','+item.lng)}&travelmode=walking`;
    link.target = '_blank'; link.rel = 'noopener noreferrer'; link.referrerPolicy = 'no-referrer';
    card.append(link); host.append(card);
  });
  if(document.getElementById('view-shelters')?.classList.contains('active-view')) renderShelterMap();
}
function importShelterFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const features = parsed && parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)
        ? parsed.features : Array.isArray(parsed) ? parsed : [];
      if (!features.length) throw new Error('В файле нет объектов GeoJSON.');
      if (features.length > 5000) throw new Error('Допускается не более 5000 точек.');
      const incoming = features.map((feature, index) => {
        if (!feature || !feature.geometry || feature.geometry.type !== 'Point') return null;
        const coordinates = feature.geometry.coordinates;
        const lng = Number(coordinates && coordinates[0]);
        const lat = Number(coordinates && coordinates[1]);
        const p = feature.properties || {};
        const name = safeText(p.name || p.title || p.operator || '',120).trim();
        if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) return null;
        const street = [p['addr:street'] || p.street, p['addr:housenumber'] || p.housenumber, p['addr:city'] || p.city].filter(Boolean).join(', ');
        const address = safeText(p.address || street || p.description || '',240).trim();
        const source = safeText(p.source || p.operator || 'Импортированный GeoJSON',120).trim();
        return {id:shelterStableId(name,lat,lng),name,address,lat,lng,source,sourceUrl:safeUrl(p.source_url || p.website || p.url || '')};
      }).filter(Boolean);
      if (!incoming.length) throw new Error('Не найдены корректные Point-точки с названием и координатами.');
      shelters = [...new Map([...shelters,...incoming].map(x=>[x.id,x])).values()].slice(0,5000);
      shelterBearingTarget = null;
      updateShelterCompassUI(null);
      saveAll(); renderShelters();
      toast(`Сохранено точек укрытий: ${incoming.length}. Их достоверность не проверялась.`);
    } catch (error) {
      toast(safeText(error.message || 'Не удалось прочитать GeoJSON.',180));
    }
  };
  reader.onerror = () => toast('Не удалось прочитать файл.');
  reader.readAsText(file);
}
function prepareReport() {
  const type = document.getElementById('reportType').value;
  const place = document.getElementById('reportPlace').value.trim();
  const details = document.getElementById('reportDetails').value.trim();
  if (!place) { toast('Укажите место словами, чтобы сообщить его оператору 112.'); return; }
  const message = [
    'Сообщение для оператора 112',
    `Тип: ${type}`,
    `Место: ${place}`,
    `Время: ${new Date().toLocaleString('ru-RU')}`,
    details ? `Дополнительно: ${details}` : ''
  ].filter(Boolean).join('\n');
  document.getElementById('reportPreview').textContent = message;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(message).then(()=>toast('Текст скопирован. Позвоните 112 сами; SkyWatch ничего не отправлял.'),()=>toast('Текст подготовлен. Позвоните 112 сами; SkyWatch ничего не отправлял.'));
  } else {
    toast('Текст подготовлен. SkyWatch ничего не отправлял.');
  }
}
function registerPWA() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
}

function exportAll(){downloadJSON('skywatch-export.json',{version:1,exportedAt:new Date().toISOString(),events,favorites,settings,shelters});}
function init(){
  document.getElementById('currentDate').textContent=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'2-digit',month:'long',year:'numeric'}).format(new Date());
  initEvents();updatePermissionState();syncNativeSubscriptions();registerPWA();updateConnectionStatus(settings.feedUrl?'checking':'disconnected');renderAll();syncWakeLock();
  if(settings.feedUrl){pollFeed(false);startFeedPolling();}
}
function closeLiveStream() {
  if (streamConnection) {
    try { streamConnection.close(); } catch (_) {}
    streamConnection = null;
  }
  streamAvailable = false;
  updateMapSourceMeta();
}

function scheduleNextFeedPoll() {
  if (feedTimer) clearTimeout(feedTimer);
  feedTimer = null;
  if (!settings.feedUrl || document.hidden) return;
  // The upstream snapshot is cached for about one minute; an open event stream lets
  // the app reduce background requests without losing change notifications.
  const delay = 60 * 1000;
  feedTimer = setTimeout(async () => {
    await pollFeed(false);
    scheduleNextFeedPoll();
  }, delay);
}

function startFeedPolling() {
  if (feedTimer) clearTimeout(feedTimer);
  feedTimer = null;
  closeLiveStream();
  if (!settings.feedUrl || document.hidden) return;

  const canStream = settings.feedUrl === DEFAULT_FEED_URL &&
    settings.favoritesOnly && favorites.length > 0 &&
    typeof window.EventSource !== 'undefined';

  if (canStream) {
    const selectedCodes = [...new Set(favorites.map(name => REGION_CODE_BY_NAME[name]).filter(Boolean))];
    if (selectedCodes.length) {
      const streamUrl = new URL('https://api.errata.page/v1/stream');
      streamUrl.searchParams.set('region', selectedCodes.join(','));
      try {
        streamConnection = new EventSource(streamUrl.href);
        streamConnection.onopen = () => {
          streamAvailable = true;
          updateMapSourceMeta();
          pollFeed(false);
          scheduleNextFeedPoll();
        };
        streamConnection.addEventListener('state', () => {
          pollFeed(false);
        });
        streamConnection.addEventListener('change', () => {
          // Fetch the normal, validated snapshot after a state-change event.
          pollFeed(false);
        });
        streamConnection.onerror = () => {
          streamAvailable = false;
          updateMapSourceMeta();
          scheduleNextFeedPoll();
        };
      } catch (_) {
        streamConnection = null;
        streamAvailable = false;
      }
    }
  }
  scheduleNextFeedPoll();
  updateMapSourceMeta();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (feedTimer) clearTimeout(feedTimer);
    feedTimer = null;
    closeLiveStream();
    syncWakeLock();
    if('speechSynthesis' in window)window.speechSynthesis.cancel();
  } else {
    if (settings.feedUrl) {
      pollFeed(false);
      startFeedPolling();
    }
    syncWakeLock();
  }
});
window.addEventListener('pagehide',()=>{if(wakeLockSentinel){wakeLockSentinel.release().catch(()=>{});wakeLockSentinel=null;}if('speechSynthesis' in window)window.speechSynthesis.cancel();});
window.addEventListener('pagehide',()=>{stopShelterCompass();shelterBearingTarget=null;});
document.addEventListener('DOMContentLoaded',init);
