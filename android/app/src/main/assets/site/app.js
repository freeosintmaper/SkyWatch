'use strict';

const STORAGE = {
  events: 'skywatch.events.v1',
  favorites: 'skywatch.favorites.v1',
  settings: 'skywatch.settings.v1'
};

// Координаты ниже — только ориентиры административных центров для подписи региона.
// Они никогда не обозначают место обнаружения, запуска или движения объекта.
const REGIONS = [
  ['Адыгея',44.61,40.10],['Алтайский край',53.35,83.76],['Амурская область',50.29,127.53],['Архангельская область',64.54,40.52],['Астраханская область',46.35,48.04],['Башкортостан',54.74,55.97],['Белгородская область',50.60,36.59],['Брянская область',53.24,34.36],['Бурятия',51.83,107.58],['Владимирская область',56.13,40.41],['Волгоградская область',48.71,44.51],['Вологодская область',59.22,39.89],['Воронежская область',51.66,39.20],['Дагестан',42.98,47.50],['Еврейская автономная область',48.79,132.92],['Забайкальский край',52.03,113.50],['Ивановская область',56.99,40.97],['Ингушетия',43.17,44.81],['Иркутская область',52.29,104.28],['Кабардино-Балкария',43.48,43.61],['Калининградская область',54.71,20.51],['Калмыкия',46.31,44.27],['Калужская область',54.51,36.26],['Камчатский край',53.04,158.65],['Карачаево-Черкесия',44.22,42.05],['Карелия',61.79,34.36],['Кемеровская область',55.35,86.09],['Кировская область',58.60,49.67],['Коми',61.67,50.84],['Костромская область',57.77,40.93],['Краснодарский край',45.04,38.98],['Красноярский край',56.01,92.87],['Крым',44.95,34.10],['Курганская область',55.45,65.34],['Курская область',51.73,36.19],['Ленинградская область',59.95,30.30],['Липецкая область',52.61,39.59],['Магаданская область',59.56,150.80],['Марий Эл',56.63,47.89],['Мордовия',54.18,45.18],['Москва',55.75,37.62],['Московская область',55.75,37.62],['Мурманская область',68.97,33.08],['Ненецкий автономный округ',67.64,53.01],['Нижегородская область',56.32,44.00],['Новгородская область',58.52,31.27],['Новосибирская область',55.03,82.92],['Омская область',54.99,73.37],['Оренбургская область',51.77,55.10],['Орловская область',52.97,36.06],['Пензенская область',53.20,45.00],['Пермский край',58.01,56.23],['Приморский край',43.12,131.89],['Псковская область',57.82,28.33],['Ростовская область',47.22,39.72],['Рязанская область',54.63,39.74],['Самарская область',53.20,50.10],['Санкт-Петербург',59.93,30.31],['Саратовская область',51.53,46.03],['Саха (Якутия)',62.03,129.73],['Сахалинская область',46.96,142.74],['Свердловская область',56.84,60.61],['Северная Осетия — Алания',43.02,44.68],['Смоленская область',54.78,32.05],['Ставропольский край',45.04,41.97],['Тамбовская область',52.72,41.45],['Татарстан',55.79,49.12],['Тверская область',56.86,35.91],['Томская область',56.50,84.97],['Тульская область',54.19,37.62],['Тыва',51.72,94.45],['Тюменская область',57.15,65.53],['Удмуртия',56.85,53.20],['Ульяновская область',54.31,48.37],['Хабаровский край',48.48,135.08],['Хакасия',53.72,91.44],['Ханты-Мансийский автономный округ',61.00,69.02],['Челябинская область',55.16,61.40],['Чечня',43.32,45.69],['Чувашия',56.14,47.25],['Чукотский автономный округ',64.73,177.51],['Ямало-Ненецкий автономный округ',66.09,76.68],['Ярославская область',57.63,39.87],
  ['Донецк (территория с особым статусом)',48.00,37.80],['Луганск (территория с особым статусом)',48.57,39.31],['Запорожская область (территория с особым статусом)',47.84,35.14],['Херсонская область (территория с особым статусом)',46.64,32.62]
].map(([name, lat, lng]) => ({ name, lat, lng }));

let events = loadJSON(STORAGE.events, []);
let favorites = loadJSON(STORAGE.favorites, []);
const storedSettings = loadJSON(STORAGE.settings, null);
let settings = Object.assign({ favoritesOnly: false, soundEnabled: false, feedUrl: './data/events.json' }, storedSettings || {});
let map = null;
let currentFeedFilter = 'all';
let previousEventIds = new Set(events.map(e => e.id));
let feedTimer = null;
let feedState = settings.feedUrl ? 'checking' : 'disconnected';

function loadJSON(key, fallback) {
  try { const parsed = JSON.parse(localStorage.getItem(key)); return parsed ?? fallback; }
  catch (_) { return fallback; }
}
function saveAll() {
  localStorage.setItem(STORAGE.events, JSON.stringify(events));
  localStorage.setItem(STORAGE.favorites, JSON.stringify(favorites));
  localStorage.setItem(STORAGE.settings, JSON.stringify(settings));
}
function safeText(value, max = 1200) { return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max); }
function fmtDate(value, withSeconds = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Время неизвестно';
  return new Intl.DateTimeFormat('ru-RU', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', ...(withSeconds ? {second:'2-digit'} : {}) }).format(date);
}
function eventTypeLabel(type) { return ({uav:'Опасность БПЛА', missile:'Ракетная опасность', air:'Авиационная опасность', cancelled:'Отбой / отмена', info:'Информационное сообщение'})[type] || 'Информационное сообщение'; }
function trustLabel(trust) { return trust === 'official' ? 'ЗАЯВЛЕНО ОФИЦИАЛЬНЫМ' : 'НЕ ПОДТВЕРЖДЕНО'; }
const LIVE_STATUS_MAX_AGE_MS = 6 * 60 * 60 * 1000;
function isEventFresh(event) {
  const age = Date.now() - new Date(event.publishedAt).getTime();
  return Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= LIVE_STATUS_MAX_AGE_MS;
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
  if (!isEventFresh(entry)) return { state:'stale', text:'Данные устарели: последнее сообщение старше 6 часов', event:entry };
  if (entry.status === 'cancelled') return { state:'clear', text:'Последнее сообщение — отбой', event:entry };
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
  const type = ['uav','missile','air','cancelled','info'].includes(raw.type) ? raw.type : 'info';
  const status = ['active','cancelled','info'].includes(raw.status) ? raw.status : (type === 'cancelled' ? 'cancelled' : 'active');
  const trust = raw.trust === 'official' ? 'official' : 'unconfirmed';
  const date = new Date(raw.publishedAt || raw.published_at || raw.timestamp || Date.now());
  if (!region || !source || !text || Number.isNaN(date.getTime())) throw new Error(`Запись ${index + 1}: нужны region, source, text и корректный publishedAt.`);
  if (region.length > 120 || source.length > 160) throw new Error(`Запись ${index + 1}: слишком длинное название региона или источника.`);
  return {
    id: stableEventId(raw, [region, source, type, status, date.toISOString(), text]),
    region, source, text, type, status, trust,
    publishedAt: date.toISOString(),
    updatedAt: new Date(raw.updatedAt || raw.updated_at || date).toISOString(),
    url: safeUrl(raw.url || raw.link || ''),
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
function renderAllEvents() {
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
  list.forEach(e => {
    const row = createEl('article','event-table-row');
    const main = createEl('div'); main.append(createEl('div','table-event-title',`${eventTypeLabel(e.type)} · ${e.region}`), createEl('div','table-event-sub',e.text));
    row.append(main, createEl('div','table-source',e.source), createEl('time','table-time',fmtDate(e.publishedAt)), createEl('div',`trust-pill ${e.trust}`,trustLabel(e.trust)));
    host.append(row);
  });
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
    const star = createEl('button',`star-btn ${favorites.includes(region.name)?'active':''}`,favorites.includes(region.name)?'★':'☆');
    star.type='button'; star.setAttribute('aria-label',favorites.includes(region.name)?'Убрать из избранного':'Добавить в избранное');
    star.addEventListener('click',()=>toggleFavorite(region.name)); top.append(star);
    card.append(top,createEl('small','',state.event?`${state.event.source} · ${fmtDate(state.event.publishedAt)}`:'Событий нет в локальном наборе'));
    const status = createEl('div','region-status'); status.append(createEl('i',`status-mini ${state.state==='alert'?'alert':state.state==='unconfirmed'?'unconfirmed':state.state==='clear'?'clear':state.state==='stale'?'stale':''}`),createEl('span','',state.text)); card.append(status);
    host.append(card);
  });
  if (!list.length) host.append(createEl('div','empty-state','Регион не найден'));
}
function stateRank(state){return ({alert:0,unconfirmed:1,clear:2,stale:3,unknown:4})[state] ?? 5;}
function renderFavorites() {
  const manager = document.getElementById('favoriteManager'); manager.replaceChildren();
  const query = document.getElementById('favoriteSearch').value.trim().toLocaleLowerCase('ru');
  REGIONS.filter(r => r.name.toLocaleLowerCase('ru').includes(query)).sort((a,b)=>a.name.localeCompare(b.name,'ru')).forEach(r => {
    const label = createEl('label','favorite-option'); const input = document.createElement('input'); input.type='checkbox'; input.checked=favorites.includes(r.name);
    input.addEventListener('change',()=>toggleFavorite(r.name)); label.append(input,createEl('span','',r.name)); manager.append(label);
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
  [...events].sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt)).forEach(e=>{const row=createEl('div','history-entry');const left=createEl('div');left.append(createEl('strong','',`${e.region} — ${eventTypeLabel(e.type)}`),createEl('small','',`${e.source} · ${trustLabel(e.trust)} · ${statusLabel(e.status, e)}`));row.append(left,createEl('time','',fmtDate(e.publishedAt)));host.append(row);});
  if(!events.length)host.append(createEl('div','empty-state','История пока пуста'));
}
function toggleFavorite(name) {
  favorites = favorites.includes(name) ? favorites.filter(x=>x!==name) : [...favorites,name];
  saveAll(); renderFavorites();renderFavoritePreview();renderRegionGrid();toast(favorites.includes(name)?'Регион добавлен в избранное':'Регион удалён из избранного');
}
function renderMap() {
  const mapHost=document.getElementById('map');
  mapHost.replaceChildren();
  const NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('class','schematic-map');
  svg.setAttribute('viewBox','0 0 920 410');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Схематическая карта регионов России. Метки указывают регионы, а не места угроз.');
  const defs=document.createElementNS(NS,'defs');
  const grad=document.createElementNS(NS,'linearGradient');grad.setAttribute('id','landFill');grad.setAttribute('x1','0');grad.setAttribute('y1','0');grad.setAttribute('x2','1');grad.setAttribute('y2','1');
  [['0%','#223d58'],['100%','#14283e']].forEach(([offset,color])=>{const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);grad.append(stop);});
  defs.append(grad);svg.append(defs);
  for(let x=70;x<920;x+=85){const line=document.createElementNS(NS,'line');line.setAttribute('x1',x);line.setAttribute('x2',x);line.setAttribute('y1','18');line.setAttribute('y2','390');line.setAttribute('class','map-grid');svg.append(line);}
  for(let y=55;y<410;y+=65){const line=document.createElementNS(NS,'line');line.setAttribute('x1','20');line.setAttribute('x2','900');line.setAttribute('y1',y);line.setAttribute('y2',y);line.setAttribute('class','map-grid');svg.append(line);}
  const project=(lng,lat)=>[30+(lng-20)/160*860,25+(78-lat)/38*350];
  const outline=[[27,59],[29,68],[37,70],[42,75],[53,77],[62,73],[73,75],[83,73],[95,77],[110,74],[125,73],[140,72],[150,70],[160,66],[169,68],[179,66],[176,62],[168,60],[163,55],[158,51],[149,50],[143,53],[137,52],[132,49],[126,50],[119,48],[113,51],[105,51],[101,54],[94,54],[88,52],[80,50],[72,53],[65,54],[58,55],[53,54],[48,52],[43,54],[39,55],[36,58],[33,57],[30,59]];
  const pathData=outline.map((p,i)=>{const [x,y]=project(p[0],p[1]);return `${i?'L':'M'}${x.toFixed(1)},${y.toFixed(1)}`;}).join(' ')+' Z';
  const shadow=document.createElementNS(NS,'path');shadow.setAttribute('d',pathData);shadow.setAttribute('class','land-shadow');svg.append(shadow);
  const land=document.createElementNS(NS,'path');land.setAttribute('d',pathData);land.setAttribute('class','land');land.setAttribute('fill','url(#landFill)');svg.append(land);
  // Калининградская область показана отдельным условным фрагментом.
  const kal=project(20.5,54.7);const kalDot=document.createElementNS(NS,'circle');kalDot.setAttribute('cx',kal[0]);kalDot.setAttribute('cy',kal[1]);kalDot.setAttribute('r','7');kalDot.setAttribute('fill','#294963');kalDot.setAttribute('stroke','#6f91b2');kalDot.setAttribute('stroke-width','2');svg.append(kalDot);
  REGIONS.forEach((region,index)=>{
    const state=regionState(region.name);const [x,y]=project(region.lng,region.lat);
    const color=state.state==='alert'?'#f16f76':state.state==='unconfirmed'?'#eab45f':state.state==='clear'?'#69c99c':'#71859a';
    const group=document.createElementNS(NS,'g');
    const title=document.createElementNS(NS,'title');title.textContent=`${region.name}: ${state.text}. Условная метка региона, не координата угрозы.`;group.append(title);
    const halo=document.createElementNS(NS,'circle');halo.setAttribute('cx',x);halo.setAttribute('cy',y);halo.setAttribute('r',state.state==='alert'||state.state==='unconfirmed'?'10':'6');halo.setAttribute('fill',color);halo.setAttribute('opacity','.16');group.append(halo);
    const dot=document.createElementNS(NS,'circle');dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r',state.state==='alert'||state.state==='unconfirmed'?'5':'3.2');dot.setAttribute('fill',color);dot.setAttribute('class','map-marker');dot.setAttribute('tabindex','0');dot.setAttribute('role','button');dot.setAttribute('aria-label',`${region.name}: ${state.text}`);
    const showInfo=()=>{const info=mapHost.querySelector('.map-info');info.replaceChildren(createEl('strong','',region.name),createEl('span','',state.text),createEl('small','',state.event?`${state.event.source} · ${fmtDate(state.event.publishedAt)}`:'В локальных данных событий нет'),createEl('small','','Условная метка региона. Не место угрозы.'));};
    dot.addEventListener('click',showInfo);dot.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showInfo();}});group.append(dot);svg.append(group);
  });
  mapHost.append(svg);
  const overlay=createEl('div','map-overlay-label','СХЕМАТИЧЕСКАЯ КАРТА · РЕГИОНАЛЬНЫЕ СТАТУСЫ');mapHost.append(overlay);
  const info=createEl('div','map-info');info.append(createEl('strong','','Выберите регион'),createEl('span','','Метки показывают субъект целиком.'),createEl('small','','Не являются координатами угрозы.'));mapHost.append(info);
}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderAll() { renderMetrics();renderRecentFeed();renderAllEvents();renderRegionGrid();renderFavorites();renderFavoritePreview();renderHistory();renderMap(); }
function setView(view) {
  document.querySelectorAll('.content-view').forEach(el=>el.classList.toggle('active-view',el.id===`view-${view}`));
  document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
  const labels={overview:'ОБЗОР',events:'ЛЕНТА СОБЫТИЙ',regions:'РЕГИОНЫ',history:'ИСТОРИЯ',favorites:'ИЗБРАННОЕ',settings:'НАСТРОЙКИ'};
  document.getElementById('breadcrumbCurrent').textContent=labels[view]||'ОБЗОР';
  document.getElementById('sidebar').classList.remove('open');
  if(view==='overview')renderMap();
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
          if(typeof parsed.settings.feedUrl==='string'){
            try{const u=new URL(parsed.settings.feedUrl,location.href);settings.feedUrl=['https:','http:'].includes(u.protocol)&&!(location.protocol==='https:'&&u.protocol!=='https:')?parsed.settings.feedUrl:'';}catch(_){settings.feedUrl='';}
          }
        }
      }
      saveAll();closeImport();renderAll();
      document.getElementById('favoritesOnly').checked=!!settings.favoritesOnly;
      document.getElementById('soundEnabled').checked=!!settings.soundEnabled;
      document.getElementById('feedUrlInput').value=settings.feedUrl||'';
      if(feedTimer)clearInterval(feedTimer);feedTimer=null;if(settings.feedUrl){pollFeed(false);startFeedPolling();}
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
  fresh.forEach(e=>{
    previousEventIds.add(e.id);
    if(settings.favoritesOnly&&!favorites.includes(e.region))return;
    if(e.status!=='active' || !isEventFresh(e))return;
    const title=`SkyWatch · ${e.region}`;
    const body=`${e.trust==='official'?'Источник помечен как официальный':'Источник не подтверждён'}: ${eventTypeLabel(e.type)}. ${e.text.slice(0,110)}`;
    try{
      if(window.SkyWatchNative && typeof window.SkyWatchNative.showNotification==='function') window.SkyWatchNative.showNotification(title,body);
      else if('Notification' in window && Notification.permission==='granted') new Notification(title,{body,tag:e.id,icon:'./assets/icon-192.svg'});
    }catch(_){}
    if(settings.soundEnabled)playTone();
  });
}
function playTone(){try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const osc=ctx.createOscillator();const gain=ctx.createGain();osc.type='sine';osc.frequency.value=740;gain.gain.value=.035;osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.16);osc.onended=()=>ctx.close();}catch(_){}}
function updateConnectionStatus(state, detail='') {
  feedState=state;
  const titles={disconnected:'Источники не подключены',checking:'Проверяем JSON-ленту',connected:'JSON-лента подключена',empty:'Лента доступна · записей нет',error:'Ошибка подключения'};
  const descriptions={disconnected:'Оперативные данные недоступны',checking:'Ожидаем ответ от указанного адреса',connected:'Получены записи из JSON-ленты. Их достоверность отдельно не проверена.',empty:'Файл доступен, но не содержит событий. Автоматический сбор источников не настроен.',error:detail||'Не удалось получить данные'};
  const topText=document.getElementById('topStatusText'); if(topText)topText.textContent=state==='connected'?'JSON-КАНАЛ ДОСТУПЕН':state==='empty'?'ЛЕНТА ДОСТУПНА · НЕТ ЗАПИСЕЙ':state==='checking'?'ПРОВЕРКА КАНАЛА':state==='error'?'ОШИБКА КАНАЛА':'LIVE-ДАННЫЕ НЕ ПОДКЛЮЧЕНЫ';
  const topDot=document.getElementById('topStatusDot');if(topDot)topDot.className=`status-pulse ${state==='connected'?'connected':state==='error'?'error':''}`;
  const sideTitle=document.getElementById('sidebarSourceTitle');if(sideTitle)sideTitle.textContent=titles[state]||titles.disconnected;
  const sideDesc=document.getElementById('sidebarSourceDesc');if(sideDesc)sideDesc.textContent=descriptions[state]||descriptions.disconnected;
  const sideDot=document.getElementById('sidebarStatusDot');if(sideDot)sideDot.className=`health-dot ${state==='connected'?'connected':state==='error'?'error':''}`;
  const st=document.getElementById('settingsSourceTitle');if(st)st.textContent=titles[state]||titles.disconnected;
  const sd=document.getElementById('settingsSourceDesc');if(sd)sd.textContent=descriptions[state]||descriptions.disconnected;
  const metric=document.getElementById('metricSources');if(metric)metric.textContent=state==='connected'?'Подключен':state==='empty'?'Файл пуст':state==='error'?'Ошибка связи':'Нет связи';
}
async function pollFeed(showToast=false) {
  if(!settings.feedUrl){updateConnectionStatus('disconnected');if(showToast)toast('Адрес JSON-ленты не задан.');return;}
  let url;
  try { url=new URL(settings.feedUrl,location.href); if(!['https:','http:'].includes(url.protocol))throw new Error('Поддерживаются только HTTP/HTTPS адреса.'); if(location.protocol==='https:'&&url.protocol!=='https:')throw new Error('На HTTPS-сайте лента должна также использовать HTTPS.'); }
  catch(err){updateConnectionStatus('error',err.message);if(showToast)toast(err.message);return;}
  updateConnectionStatus('checking');
  try {
    const response=await fetch(url.href,{method:'GET',cache:'no-store',headers:{'Accept':'application/json'}});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const parsed=await response.json();
    const incoming=validateImport(parsed).map(e=>({...e,origin:'feed'}));
    const fresh=incoming.filter(e=>!previousEventIds.has(e.id));
    events=[...events.filter(e=>e.origin!=='feed'),...incoming].sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt)).slice(0,5000);
    settings.feedLastSuccess=new Date().toISOString();
    saveAll();
    notifyForNewEvents(fresh);
    previousEventIds=new Set(events.map(e=>e.id));
    updateConnectionStatus(incoming.length ? 'connected' : 'empty');
    renderAll();
    if(showToast)toast(`JSON-лента обновлена. Получено сообщений: ${incoming.length}`);
  } catch(err) {
    updateConnectionStatus('error',`Проверьте адрес, доступность сервера и CORS. ${safeText(err.message,90)}`);
    renderMetrics();
    if(showToast)toast('Не удалось получить JSON-ленту. Проверьте адрес и CORS.');
  }
}
function configureFeed() {
  const input=document.getElementById('feedUrlInput');
  const value=input.value.trim();
  if(value){try{const u=new URL(value,location.href);if(!['https:','http:'].includes(u.protocol))throw new Error();if(location.protocol==='https:'&&u.protocol!=='https:')throw new Error();}catch(_){toast('Укажите корректный HTTPS-адрес или относительный путь к JSON-файлу.');return;}}
  settings.feedUrl=value;saveAll();
  if(feedTimer)clearInterval(feedTimer);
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
  document.getElementById('notifyBtn').addEventListener('click',requestNotifications);
  document.getElementById('permissionBtn').addEventListener('click',requestNotifications);
  document.getElementById('eventSearch').addEventListener('input',renderAllEvents);
  document.getElementById('eventTypeFilter').addEventListener('change',renderAllEvents);
  document.getElementById('eventTrustFilter').addEventListener('change',renderAllEvents);
  document.getElementById('regionSearch').addEventListener('input',renderRegionGrid);
  document.getElementById('regionSort').addEventListener('change',renderRegionGrid);
  document.getElementById('favoriteSearch').addEventListener('input',renderFavorites);
  document.getElementById('favoritesOnly').checked=!!settings.favoritesOnly;
  document.getElementById('soundEnabled').checked=!!settings.soundEnabled;
  document.getElementById('feedUrlInput').value=settings.feedUrl||'';
  document.getElementById('saveFeedUrl').addEventListener('click',configureFeed);
  document.getElementById('favoritesOnly').addEventListener('change',e=>{settings.favoritesOnly=e.target.checked;saveAll();});
  document.getElementById('soundEnabled').addEventListener('change',e=>{settings.soundEnabled=e.target.checked;saveAll();});
  document.getElementById('exportBtn').addEventListener('click',exportAll);
  document.getElementById('settingsExportBtn').addEventListener('click',exportAll);
  document.getElementById('clearBtn').addEventListener('click',()=>{if(confirm('Удалить все импортированные события на этом устройстве?')){events=[];previousEventIds.clear();saveAll();renderAll();toast('Локальные события удалены');}});
}
function exportAll(){downloadJSON('skywatch-export.json',{version:1,exportedAt:new Date().toISOString(),events,favorites,settings});}
function init(){
  document.getElementById('currentDate').textContent=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'2-digit',month:'long',year:'numeric'}).format(new Date());
  initEvents();updatePermissionState();updateConnectionStatus(settings.feedUrl?'checking':'disconnected');renderAll();
  if(settings.feedUrl){pollFeed(false);startFeedPolling();}
}
function startFeedPolling(){
  if(feedTimer)clearInterval(feedTimer);
  if(!settings.feedUrl || document.hidden)return;
  feedTimer=setInterval(()=>{if(!document.hidden)pollFeed(false);},45000);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(feedTimer)clearInterval(feedTimer);feedTimer=null;}
  else if(settings.feedUrl){pollFeed(false);startFeedPolling();}
});

document.addEventListener('DOMContentLoaded',init);
