// ====================== TELEGRAM ======================
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#16161d');
  tg.setBackgroundColor('#0f0f13');
  document.documentElement.style.setProperty('--tg-theme-bg', tg.themeParams.bg_color || '#0f0f13');
}

// ====================== DATA ======================
const ROLES = {
  player: { id: 'player', name: 'Игрок', prefix: 'Игрок', class: 'player', level: 0 },
  helper: { id: 'helper', name: 'Хелпер', prefix: 'Хелпер', class: 'helper', level: 1 },
  mod: { id: 'mod', name: 'Модератор', prefix: 'Мод', class: 'mod', level: 2 },
  admin: { id: 'admin', name: 'Администратор', prefix: 'Админ', class: 'admin', level: 3 },
  zga: { id: 'zga', name: 'Заместитель ГА', prefix: 'ЗГА', class: 'zga', level: 4 },
  ga: { id: 'ga', name: 'Главный Администратор', prefix: 'ГА', class: 'ga', level: 5 },
  leader: { id: 'leader', name: 'Лидер фракции', prefix: 'Лидер', class: 'leader', level: 3 },
  opg_leader: { id: 'opg_leader', name: 'Лидер ОПГ', prefix: 'Лидер ОПГ', class: 'opg', level: 3 },
  tech: { id: 'tech', name: 'Тех. Админ', prefix: 'Тех.Админ', class: 'tech', level: 4 },
  dev: { id: 'dev', name: 'Разработчик', prefix: 'Разработчик', class: 'dev', level: 6 }
};

const STATUS = {
  open: { id: 'open', label: 'Открыта', class: 'open' },
  review: { id: 'review', label: 'На рассмотрении', class: 'review' },
  need_proof: { id: 'need_proof', label: 'Нужны доказательства', class: 'review' },
  resolved: { id: 'resolved', label: 'Решена', class: 'resolved' },
  rejected: { id: 'rejected', label: 'Отклонена', class: 'rejected' },
  closed: { id: 'closed', label: 'Закрыта', class: 'closed' },
  expired: { id: 'expired', label: 'Просрочена', class: 'expired' }
};

const SERVERS = ['Sakura #1', 'Sakura #2', 'Sakura #3', 'Sakura #4'];
const FACTIONS = [
  { id: 'mvd', name: 'МВД', color: '#3498db' },
  { id: 'army', name: 'Армия', color: '#2ecc71' },
  { id: 'gov', name: 'Правительство', color: '#9b59b6' },
  { id: 'med', name: 'Больница', color: '#e74c3c' },
  { id: 'opg1', name: 'ОПГ «Сакура»', color: '#c45cff' },
  { id: 'opg2', name: 'ОПГ «Тень»', color: '#8e44ad' }
];

const QUICK_REPLIES = [
  { id: 'no_proof', title: 'Нет доказательств', text: 'Здравствуйте.\n\nВаша жалоба отклонена: отсутствуют доказательства от первого лица (скрин/видео с датой и временем).\n\nПриятной игры!' },
  { id: 'bad_form', title: 'Не по форме', text: 'Здравствуйте.\n\nЖалоба отклонена — оформление не соответствует правилам форума (отсутствуют обязательные поля / шаблон).\n\nПриятной игры!' },
  { id: 'approved_warn', title: 'Одобрено — варн', text: 'Здравствуйте.\n\nЖалоба рассмотрена. Нарушителю выдан предупреждение.\n\nПриятной игры!' },
  { id: 'approved_ban', title: 'Одобрено — бан', text: 'Здравствуйте.\n\nЖалоба рассмотрена. Нарушителю выдан бан.\n\nПриятной игры!' },
  { id: 'need_more', title: 'Нужны доп. доказательства', text: 'Здравствуйте.\n\nДля рассмотрения жалобы необходимы дополнительные доказательства. Пришлите, пожалуйста, в течение 24 часов.\n\nПриятной игры!' },
  { id: 'taken', title: 'Принято в работу', text: 'Здравствуйте.\n\nЖалоба принята в работу. Ожидайте решения.' }
];

// ====================== STORAGE ======================
const DB = {
  get(key, def = null) {
    try { return JSON.parse(localStorage.getItem('sakura_' + key)) ?? def; } catch { return def; }
  },
  set(key, val) { localStorage.setItem('sakura_' + key, JSON.stringify(val)); }
};

function initDemoData() {
  if (DB.get('initialized')) return;

  const user = {
    id: tg?.initDataUnsafe?.user?.id || 10001,
    username: tg?.initDataUnsafe?.user?.username || 'demo_player',
    first_name: tg?.initDataUnsafe?.user?.first_name || 'Демо',
    gameNick: 'Sakura_Player',
    server: 'Sakura #1',
    roles: ['player'],
    faction: null,
    createdAt: Date.now()
  };
  DB.set('user', user);

  const threads = [
    {
      id: 1, type: 'news', title: 'Открытие форума Sakura Mobile RP', status: 'closed',
      authorId: 1, authorNick: 'Sakura_Dev', authorRoles: ['dev'], server: null,
      body: 'Добро пожаловать на официальный форум проекта Sakura Mobile RP.\n\nЗдесь вы можете подавать жалобы, писать заявления во фракции, предлагать улучшения и общаться.\n\nСоблюдайте правила. Удачи на серверах!',
      createdAt: Date.now() - 86400000 * 2, posts: [], pinned: true, views: 342
    },
    {
      id: 2, type: 'complaint_player', title: 'Kill_All // ДМ на спавне', status: 'open',
      authorId: 10001, authorNick: 'Sakura_Player', authorRoles: ['player'], server: 'Sakura #1',
      body: 'Ник нарушителя: Kill_All\nСервер: Sakura #1\nДата/время: 05.12.2026 18:40\n\nСуть: Игрок без причины убил меня на спавне (ДМ). Доказательства: https://example.com/proof1\n\nПрошу рассмотреть.',
      createdAt: Date.now() - 3600000 * 5, posts: [], pinned: false, views: 12,
      history: [{ by: 'system', at: Date.now() - 3600000 * 5, status: 'open', note: 'Создана' }]
    },
    {
      id: 3, type: 'complaint_admin', title: 'Admin_X // Необоснованный бан', status: 'review',
      authorId: 10002, authorNick: 'Victim_123', authorRoles: ['player'], server: 'Sakura #2',
      body: 'Ник админа: Admin_X\nСервер: Sakura #2\nДата: 04.12.2026\n\nПолучил бан на 3 дня без объяснения. Доказательств нарушения нет. Прошу разобраться.',
      createdAt: Date.now() - 86400000, posts: [
        { id: 1, authorId: 200, authorNick: 'Mod_Alex', authorRoles: ['mod'], text: 'Здравствуйте.\n\nЖалоба принята в работу. Проверяем логи.', createdAt: Date.now() - 3600000 * 10, internal: false }
      ], pinned: false, views: 28,
      assignee: 200, history: [
        { by: 'system', at: Date.now() - 86400000, status: 'open' },
        { by: 'Mod_Alex', at: Date.now() - 3600000 * 10, status: 'review', note: 'Взято в работу' }
      ]
    },
    {
      id: 4, type: 'faction_app', title: 'Заявление в МВД — Sakura_Player', status: 'open',
      authorId: 10001, authorNick: 'Sakura_Player', authorRoles: ['player'], server: 'Sakura #1',
      body: 'Ник: Sakura_Player\nСервер: Sakura #1\nВозраст: 19\nОпыт RP: 1.5 года\nПочему хочу: Хочу развиваться в гос. структурах, знаю правила, готов к дисциплине.',
      createdAt: Date.now() - 7200000, posts: [], pinned: false, views: 5, faction: 'mvd'
    },
    {
      id: 5, type: 'news', title: 'Обновление правил — декабрь 2026', status: 'closed',
      authorId: 1, authorNick: 'Sakura_GA', authorRoles: ['ga'], server: null,
      body: 'Внесены изменения в правила проекта:\n— Ужесточены наказания за ДМ\n— Обновлены правила ОПГ\n— Добавлен новый раздел по апелляциям\n\nЧитайте полный текст в разделе «Правила».',
      createdAt: Date.now() - 86400000 * 5, posts: [], pinned: true, views: 891
    }
  ];
  DB.set('threads', threads);
  DB.set('notifications', [
    { id: 1, text: 'Ваша жалоба #2 принята в работу', read: false, at: Date.now() - 3600000 },
    { id: 2, text: 'Новая новость: Обновление правил', read: false, at: Date.now() - 86400000 * 5 }
  ]);
  DB.set('initialized', true);
}

// ====================== PERMISSIONS ======================
function getHighestRole(roles) {
  if (!roles || !roles.length) return ROLES.player;
  return roles.map(r => ROLES[r] || ROLES.player).sort((a, b) => b.level - a.level)[0];
}

function can(action, user = getUser()) {
  const roles = user.roles || ['player'];
  const has = (...ids) => ids.some(id => roles.includes(id));
  switch (action) {
    case 'create_thread': return true;
    case 'reply_complaint': return has('helper', 'mod', 'admin', 'ga', 'zga', 'tech', 'dev');
    case 'change_status': return has('mod', 'admin', 'ga', 'zga', 'tech', 'dev');
    case 'review_faction_app': return has('leader', 'admin', 'ga', 'zga', 'tech', 'dev');
    case 'write_faction': return has('leader', 'admin', 'ga', 'zga', 'tech', 'dev');
    case 'create_news': return has('admin', 'ga', 'zga', 'tech', 'dev');
    case 'edit_others': return has('mod', 'admin', 'ga', 'zga', 'tech', 'dev');
    case 'give_roles': return has('ga', 'zga', 'tech', 'dev');
    case 'admin_panel': return has('mod', 'admin', 'ga', 'zga', 'tech', 'dev');
    default: return false;
  }
}

function getUser() { return DB.get('user') || { roles: ['player'], gameNick: 'Гость' }; }

// ====================== UI HELPERS ======================
const main = document.getElementById('main');
const headerTitle = document.getElementById('headerTitle');
const backBtn = document.getElementById('backBtn');
const overlay = document.getElementById('overlay');
const bottomSheet = document.getElementById('bottomSheet');
const toastEl = document.getElementById('toast');

let currentScreen = 'home';
let historyStack = [];
let currentThreadId = null;

function haptic(type = 'light') {
  try { tg?.HapticFeedback?.impactOccurred(type); } catch {}
}

function showToast(msg, type = '') {
  toastEl.textContent = msg;
  toastEl.className = 'toast show ' + type;
  setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function setTitle(t) { headerTitle.textContent = t; }

function showBack(show) {
  backBtn.classList.toggle('hidden', !show);
}

function navigate(screenId, title, push = true) {
  if (push && currentScreen !== screenId) historyStack.push({ screen: currentScreen, title: headerTitle.textContent });
  currentScreen = screenId;
  setTitle(title || 'Sakura Forum');
  showBack(historyStack.length > 0);
  render();
  main.scrollTop = 0;
}

function goBack() {
  if (historyStack.length === 0) return;
  const prev = historyStack.pop();
  currentScreen = prev.screen;
  setTitle(prev.title);
  showBack(historyStack.length > 0);
  render();
  main.scrollTop = 0;
  haptic('light');
}

backBtn.addEventListener('click', goBack);

// Tab bar
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const t = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    tab.classList.add('active');
    historyStack = [];
    if (t === 'home') navigate('home', 'Sakura Forum', false);
    else if (t === 'forum') navigate('forum', 'Разделы', false);
    else if (t === 'create') openCreateSheet();
    else if (t === 'notifications') navigate('notifications', 'Уведомления', false);
    else if (t === 'profile') navigate('profile', 'Профиль', false);
    haptic('light');
  });
});

// Overlay
overlay.addEventListener('click', e => {
  if (e.target === overlay) closeSheet();
});

function openSheet(html) {
  bottomSheet.innerHTML = `<div class="sheet-handle"></div>` + html;
  overlay.classList.remove('hidden');
  requestAnimationFrame(() => overlay.classList.add('show'));
}

function closeSheet() {
  overlay.classList.remove('show');
  setTimeout(() => overlay.classList.add('hidden'), 280);
}

// ====================== RENDER ======================
function render() {
  updateNotifBadge();
  if (currentScreen === 'home') renderHome();
  else if (currentScreen === 'forum') renderForum();
  else if (currentScreen === 'notifications') renderNotifications();
  else if (currentScreen === 'profile') renderProfile();
  else if (currentScreen === 'thread') renderThread(currentThreadId);
  else if (currentScreen === 'section') renderSection(window._sectionId);
  else if (currentScreen === 'admin') renderAdmin();
  else if (currentScreen === 'rules') renderRules();
  else if (currentScreen === 'faq') renderFaq();
  else if (currentScreen === 'terms') renderTerms();
  else if (currentScreen === 'create_form') renderCreateForm(window._formType);
}

function updateNotifBadge() {
  const notifs = DB.get('notifications', []);
  const unread = notifs.filter(n => !n.read).length;
  const badge = document.getElementById('notifBadge');
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.classList.remove('hidden');
  } else badge.classList.add('hidden');
}

function renderHome() {
  const user = getUser();
  const threads = DB.get('threads', []);
  const news = threads.filter(t => t.type === 'news').slice(0, 3);
  const openComplaints = threads.filter(t => t.type.startsWith('complaint') && t.status === 'open').length;

  main.innerHTML = `
    <div class="screen enter-active">
      <div style="margin-bottom:16px">
        <div style="font-size:13px;color:var(--text3)">Привет,</div>
        <div style="font-size:22px;font-weight:700;letter-spacing:-0.4px">${user.gameNick || user.first_name}</div>
      </div>

      <div class="quick-actions">
        <button class="quick-btn" onclick="openCreateSheet('complaint_player')"><span>⚠️</span>Жалоба</button>
        <button class="quick-btn" onclick="openCreateSheet('faction_app')"><span>📝</span>Заявление</button>
        <button class="quick-btn" onclick="navigate('rules','Правила')"><span>📜</span>Правила</button>
        <button class="quick-btn" onclick="navigate('faq','FAQ')"><span>❓</span>Помощь</button>
      </div>

      ${can('admin_panel') ? `
      <div class="card" style="background:linear-gradient(135deg,rgba(196,92,255,0.12),rgba(233,30,140,0.08));border-color:rgba(196,92,255,0.25)" onclick="navigate('admin','Админ-панель')">
        <div class="card-title">Админ-панель</div>
        <div class="card-meta">Открытых жалоб: ${openComplaints}</div>
      </div>` : ''}

      <div class="section-title">Новости и важное</div>
      ${news.map((t, i) => threadCard(t, i)).join('') || '<div class="empty">Пока пусто</div>'}

      <div class="section-title">Последние темы</div>
      ${threads.filter(t => t.type !== 'news').slice(0, 5).map((t, i) => threadCard(t, i + 3)).join('')}
    </div>
  `;
}

function threadCard(t, idx = 0) {
  const st = STATUS[t.status] || STATUS.open;
  const role = getHighestRole(t.authorRoles);
  return `
    <div class="card stagger-item" style="animation-delay:\( {idx * 40}ms" onclick="openThread( \){t.id})">
      <div class="flex justify-between align-center">
        <div class="card-title" style="flex:1;padding-right:8px">${escapeHtml(t.title)}</div>
        <span class="badge-status \( {st.class}"> \){st.label}</span>
      </div>
      <div class="card-meta">
        <span class="prefix \( {role.class}"> \){role.prefix}</span>
        <span>${escapeHtml(t.authorNick)}</span>
        ${t.server ? `<span>· ${t.server}</span>` : ''}
        <span>· ${timeAgo(t.createdAt)}</span>
      </div>
      <div class="card-preview">${escapeHtml(t.body.slice(0, 120))}...</div>
    </div>
  `;
}

function openThread(id) {
  currentThreadId = id;
  navigate('thread', 'Тема');
  haptic('light');
}

function renderThread(id) {
  const threads = DB.get('threads', []);
  const t = threads.find(x => x.id === id);
  if (!t) { main.innerHTML = '<div class="empty">Тема не найдена</div>'; return; }

  const st = STATUS[t.status] || STATUS.open;
  const role = getHighestRole(t.authorRoles);
  const user = getUser();
  const canReply = can('reply_complaint') || t.authorId === user.id;
  const canStatus = can('change_status');

  main.innerHTML = `
    <div class="screen enter-active">
      <div class="thread-header">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.3px;margin-bottom:8px">${escapeHtml(t.title)}</div>
        <div class="card-meta">
          <span class="prefix \( {role.class}"> \){role.prefix}</span>
          <span>${escapeHtml(t.authorNick)}</span>
          ${t.server ? `<span>· ${t.server}</span>` : ''}
          <span>· ${timeAgo(t.createdAt)}</span>
        </div>
        <div style="margin-top:8px"><span class="badge-status \( {st.class}"> \){st.label}</span></div>
      </div>

      <div class="thread-body">${escapeHtml(t.body)}</div>

      ${t.history && t.history.length ? `
        <div class="section-title">История статусов</div>
        \( {t.history.map(h => `<div class="text-sm text-secondary mb-8"> \){timeAgo(h.at)} — ${STATUS[h.status]?.label || h.status} ${h.by !== 'system' ? '(' + h.by + ')' : ''}</div>`).join('')}
      ` : ''}

      <div class="section-title">Ответы (${t.posts?.length || 0})</div>
      ${(t.posts || []).map(p => {
        const pr = getHighestRole(p.authorRoles);
        return `
          <div class="post">
            <div class="post-header">
              <span class="prefix \( {pr.class}"> \){pr.prefix}</span>
              <span class="post-author">${escapeHtml(p.authorNick)}</span>
              <span class="post-time">${timeAgo(p.createdAt)}</span>
            </div>
            <div class="post-text">${escapeHtml(p.text)}</div>
            ${p.internal ? '<div class="internal-note">Внутренний комментарий (виден только администрации)</div>' : ''}
          </div>
        `;
      }).join('') || '<div class="empty" style="padding:20px">Ответов пока нет</div>'}

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
        \( {canReply && t.status !== 'closed' ? `<button class="btn btn-primary btn-block" onclick="openReplySheet( \){t.id})">Ответить</button>` : ''}
        ${canStatus ? `
          <button class="btn btn-secondary btn-block" onclick="openStatusSheet(${t.id})">Изменить статус</button>
          <button class="btn btn-secondary btn-block" onclick="takeInWork(${t.id})">Взять в работу</button>
        ` : ''}
      </div>
    </div>
  `;
}

function renderForum() {
  main.innerHTML = `
    <div class="screen enter-active">
      <div class="section-title">Глобальные</div>
      <div class="card" onclick="navigate('section','Новости');window._sectionId='news'">Новости проекта</div>
      <div class="card" onclick="navigate('rules','Правила проекта')">Основные правила</div>
      <div class="card" onclick="navigate('faq','Помощь новичкам')">Помощь + FAQ</div>
      <div class="card" onclick="navigate('terms','RP-термины')">Словарь RP-терминов</div>
      <div class="card" onclick="navigate('section','Тех. раздел');window._sectionId='tech'">Технический раздел</div>
      <div class="card" onclick="navigate('section','Донат');window._sectionId='donate'">Донат и покупки</div>
      <div class="card" onclick="navigate('section','Предложения');window._sectionId='suggest'">Предложения</div>
      <div class="card" onclick="navigate('section','Общение');window._sectionId='offtop'">Общение / Оффтоп</div>

      <div class="section-title">Сервера</div>
      ${SERVERS.map(s => `
        <div class="card" onclick="navigate('section','\( {s}');window._sectionId='server_ \){s}'">
          <div class="card-title">${s}</div>
          <div class="card-meta">Жалобы · Заявления · ЧС · Отчёты</div>
        </div>
      `).join('')}

      <div class="section-title">Фракции</div>
      ${FACTIONS.map(f => `
        <div class="card" onclick="navigate('section','\( {f.name}');window._sectionId='faction_ \){f.id}'">
          <div class="card-title" style="color:\( {f.color}"> \){f.name}</div>
          <div class="card-meta">Инфо · Устав · Набор · ЧС</div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderSection(id) {
  const threads = DB.get('threads', []);
  let list = [];
  let title = 'Раздел';

  if (id === 'news') { list = threads.filter(t => t.type === 'news'); title = 'Новости'; }
  else if (id?.startsWith('server_')) {
    const srv = id.replace('server_', '');
    list = threads.filter(t => t.server === srv);
    title = srv;
  } else if (id?.startsWith('faction_')) {
    const fid = id.replace('faction_', '');
    list = threads.filter(t => t.faction === fid || (t.type === 'faction_app' && t.faction === fid));
    title = FACTIONS.find(f => f.id === fid)?.name || 'Фракция';
  } else {
    list = threads.filter(t => t.type === id || t.type?.includes(id));
  }

  main.innerHTML = `
    <div class="screen enter-active">
      <div class="section-title">${title}</div>
      ${list.length ? list.map((t, i) => threadCard(t, i)).join('') : '<div class="empty"><div class="empty-icon">📭</div>Тем пока нет</div>'}
      <button class="btn btn-primary btn-block mt-12" onclick="openCreateSheet()">Создать тему</button>
    </div>
  `;
}

function renderNotifications() {
  const notifs = DB.get('notifications', []);
  main.innerHTML = `
    <div class="screen enter-active">
      ${notifs.length ? notifs.map((n, i) => `
        <div class="card stagger-item" style="animation-delay:\( {i*30}ms; \){n.read ? 'opacity:0.6' : ''}" onclick="markRead(${n.id})">
          <div class="card-title" style="font-size:14px">${escapeHtml(n.text)}</div>
          <div class="card-meta">${timeAgo(n.at)}</div>
        </div>
      `).join('') : '<div class="empty"><div class="empty-icon">🔔</div>Нет уведомлений</div>'}
    </div>
  `;
}

function markRead(id) {
  const notifs = DB.get('notifications', []);
  const n = notifs.find(x => x.id === id);
  if (n) n.read = true;
  DB.set('notifications', notifs);
  render();
}

function renderProfile() {
  const user = getUser();
  const role = getHighestRole(user.roles);
  main.innerHTML = `
    <div class="screen enter-active">
      <div class="profile-header">
        <div class="avatar">${(user.gameNick || 'U')[0].toUpperCase()}</div>
        <div class="profile-name">${escapeHtml(user.gameNick || user.first_name)}</div>
        <div class="profile-roles">
          ${(user.roles || ['player']).map(r => {
            const rr = ROLES[r] || ROLES.player;
            return `<span class="prefix \( {rr.class}"> \){rr.prefix}</span>`;
          }).join('')}
        </div>
        <div class="text-sm text-secondary mt-8">Сервер: ${user.server || 'не указан'}</div>
      </div>

      <div class="card">
        <div class="form-group">
          <label class="form-label">Игровой ник</label>
          <input class="form-input" id="profNick" value="${escapeHtml(user.gameNick || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">Сервер</label>
          <select class="form-select" id="profServer">
            \( {SERVERS.map(s => `<option value=" \){s}" \( {user.server === s ? 'selected' : ''}> \){s}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary btn-block" onclick="saveProfile()">Сохранить</button>
      </div>

      ${can('admin_panel') ? `<button class="btn btn-secondary btn-block mt-12" onclick="navigate('admin','Админ-панель')">Админ-панель</button>` : ''}
      <button class="btn btn-ghost btn-block mt-8" onclick="resetDemo()">Сбросить демо-данные</button>
    </div
