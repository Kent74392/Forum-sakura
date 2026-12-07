/**
 * Sakura Mobile RP — Forum Mini App
 * Frontend (localStorage + Telegram WebApp API)
 */

(function () {
  'use strict';

  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
    tg.setHeaderColor('#16161d');
    tg.setBackgroundColor('#0f0f13');
  }

  // ========== CONSTANTS & ROLES ==========
  const ROLES = {
    player: { id: 'player', name: 'Игрок', prefix: '[Игрок]', cls: 'prefix-player', level: 0 },
    helper: { id: 'helper', name: 'Хелпер', prefix: '[Хелпер]', cls: 'prefix-helper', level: 10 },
    mod: { id: 'mod', name: 'Модератор', prefix: '[Мод]', cls: 'prefix-mod', level: 20 },
    admin: { id: 'admin', name: 'Администратор', prefix: '[Админ]', cls: 'prefix-admin', level: 30 },
    zga: { id: 'zga', name: 'Заместитель ГА', prefix: '[ЗГА]', cls: 'prefix-zga', level: 40 },
    ga: { id: 'ga', name: 'Главный Администратор', prefix: '[ГА]', cls: 'prefix-ga', level: 50 },
    leader: { id: 'leader', name: 'Лидер фракции', prefix: '[Лидер]', cls: 'prefix-leader', level: 25 },
    zleader: { id: 'zleader', name: 'Зам. лидера', prefix: '[Зам.лидера]', cls: 'prefix-leader', level: 22 },
    opg_leader: { id: 'opg_leader', name: 'Лидер ОПГ', prefix: '[Лидер ОПГ]', cls: 'prefix-leader', level: 25 },
    tech: { id: 'tech', name: 'Тех. Админ', prefix: '[Тех.Админ]', cls: 'prefix-tech', level: 35 },
    dev: { id: 'dev', name: 'Разработчик', prefix: '[Разработчик]', cls: 'prefix-dev', level: 100 },
  };

  const PERMS = {
    create_topic: ['player', 'helper', 'mod', 'admin', 'ga', 'zga', 'leader', 'zleader', 'opg_leader', 'tech', 'dev'],
    create_complaint: ['player', 'helper', 'mod', 'admin', 'ga', 'zga', 'leader', 'zleader', 'opg_leader', 'tech', 'dev'],
    reply_complaint: ['helper', 'mod', 'admin', 'ga', 'zga', 'tech', 'dev'],
    change_status: ['mod', 'admin', 'ga', 'zga', 'tech', 'dev'],
    create_application: ['player', 'helper', 'mod', 'admin', 'ga', 'zga', 'leader', 'zleader', 'opg_leader', 'tech', 'dev'],
    review_application: ['leader', 'zleader', 'opg_leader', 'tech', 'dev', 'admin', 'ga', 'zga'],
    write_faction: ['admin', 'ga', 'zga', 'leader', 'zleader', 'opg_leader', 'tech', 'dev'],
    create_news: ['admin', 'ga', 'zga', 'tech', 'dev'],
    edit_delete: ['mod', 'admin', 'ga', 'zga', 'tech', 'dev'],
    give_roles: ['ga', 'zga', 'tech', 'dev'],
    admin_panel: ['mod', 'admin', 'ga', 'zga', 'tech', 'dev'],
  };

  const STATUS = {
    open: { id: 'open', label: 'Открыта', cls: 'status-open' },
    in_progress: { id: 'in_progress', label: 'На рассмотрении', cls: 'status-in_progress' },
    need_proof: { id: 'need_proof', label: 'Доп. доказательства', cls: 'status-need_proof' },
    resolved: { id: 'resolved', label: 'Решена', cls: 'status-resolved' },
    rejected: { id: 'rejected', label: 'Отклонена', cls: 'status-rejected' },
    closed: { id: 'closed', label: 'Закрыта', cls: 'status-closed' },
    overdue: { id: 'overdue', label: 'Просрочена', cls: 'status-overdue' },
  };

  const SERVERS = [
    { id: '1', name: 'Сервер 1' },
    { id: '2', name: 'Сервер 2' },
    { id: '3', name: 'Сервер 3' },
    { id: '4', name: 'Сервер 4' },
  ];

  const FACTIONS = [
    { id: 'mvd', name: 'МВД', icon: '🚔' },
    { id: 'army', name: 'Армия', icon: '🎖️' },
    { id: 'gov', name: 'Правительство', icon: '🏛️' },
    { id: 'hospital', name: 'Больница', icon: '🏥' },
    { id: 'opg1', name: 'ОПГ «Восточные»', icon: '🖤' },
    { id: 'opg2', name: 'ОПГ «Запад»', icon: '💀' },
    { id: 'family1', name: 'Семья «Сакура»', icon: '🌸' },
  ];

  // ========== STORAGE ==========
  const DB = {
    get(key, def) {
      try {
        const v = localStorage.getItem('sakura_' + key);
        return v ? JSON.parse(v) : def;
      } catch { return def; }
    },
    set(key, val) {
      localStorage.setItem('sakura_' + key, JSON.stringify(val));
    },
  };

  // ========== DEMO DATA ==========
  function seedIfEmpty() {
    if (DB.get('seeded')) return;

    const users = {
      demo: {
        id: 'demo',
        tgId: 0,
        username: 'DemoUser',
        firstName: 'Демо',
        nick: 'Sakura_Player',
        server: '1',
        roles: ['player'],
        faction: null,
        createdAt: Date.now() - 86400000 * 30,
      },
    };

    const news = [
      {
        id: 'n1',
        title: 'Открытие форума Sakura Mobile RP',
        body: 'Добро пожаловать на официальный форум проекта! Здесь вы можете подавать жалобы, заявления во фракции, читать правила и общаться.',
        date: Date.now() - 86400000 * 2,
        author: 'Администрация',
      },
      {
        id: 'n2',
        title: 'Обновление правил форума',
        body: 'Добавлены новые категории жалоб и уточнены требования к доказательствам. Просьба ознакомиться.',
        date: Date.now() - 86400000,
        author: 'ГА',
      },
      {
        id: 'n3',
        title: 'Набор в администрацию',
        body: 'Открыт набор на должности Хелпера и Модератора. Требования: знание правил, адекватность, активность.',
        date: Date.now() - 3600000 * 12,
        author: 'ГА',
      },
    ];

    const topics = [
      {
        id: 't1',
        type: 'complaint_player',
        category: 'server1_complaints',
        title: 'Ivan_Petrov // ДМ на площади',
        status: 'open',
        server: '1',
        authorId: 'demo',
        authorNick: 'Sakura_Player',
        authorRoles: ['player'],
        createdAt: Date.now() - 3600000 * 5,
        updatedAt: Date.now() - 3600000 * 5,
        body: `Ник нарушителя: Ivan_Petrov
Сервер: 1
Дата и время: 07.12.2026, 18:30
Место: Площадь у мэрии

Суть: Игрок без причины начал стрелять по мирным жителям, убил 3 человек. NonRP поведение.

Доказательства:
https://example.com/proof1.mp4

Дополнительно: Нарушитель после смерти писал в OOC оскорбления.`,
        replies: [],
        history: [{ at: Date.now() - 3600000 * 5, by: 'system', action: 'created', status: 'open' }],
        assignee: null,
        pinned: false,
      },
      {
        id: 't2',
        type: 'complaint_player',
        category: 'server1_complaints',
        title: 'Alex_Kill // PG + DB',
        status: 'in_progress',
        server: '1',
        authorId: 'u2',
        authorNick: 'Cool_Gamer',
        authorRoles: ['player'],
        createdAt: Date.now() - 86400000,
        updatedAt: Date.now() - 3600000 * 2,
        body: `Ник нарушителя: Alex_Kill
Сервер: 1
Дата: 06.12.2026
Суть: PowerGaming + DriveBy на транспорте без причины.
Доказательства: https://example.com/clip2.mp4`,
        replies: [
          {
            id: 'r1',
            authorId: 'mod1',
            authorNick: 'Moderator_Max',
            authorRoles: ['mod'],
            body: 'Здравствуйте!\n\nЖалоба принята в работу. Проверяю доказательства.\n\nС уважением,\nМодератор Max',
            createdAt: Date.now() - 3600000 * 2,
            internal: false,
          },
        ],
        history: [
          { at: Date.now() - 86400000, by: 'system', action: 'created', status: 'open' },
          { at: Date.now() - 3600000 * 2, by: 'mod1', action: 'status', status: 'in_progress' },
        ],
        assignee: 'mod1',
        pinned: false,
      },
      {
        id: 't3',
        type: 'application',
        category: 'mvd_apps',
        title: 'Заявление в МВД — Sakura_Player',
        status: 'open',
        server: '1',
        authorId: 'demo',
        authorNick: 'Sakura_Player',
        authorRoles: ['player'],
        createdAt: Date.now() - 3600000 * 20,
        updatedAt: Date.now() - 3600000 * 20,
        body: `Ник: Sakura_Player
Сервер: 1
Возраст: 19
Опыт в RP: 1.5 года (CRMP, SAMP)
Почему хочу в МВД: Хочу развивать гос. структуры, знаю устав, готов работать в патруле и на постах.
Готовность к собеседованию: Да`,
        replies: [],
        history: [{ at: Date.now() - 3600000 * 20, by: 'system', action: 'created', status: 'open' }],
        assignee: null,
        pinned: false,
        faction: 'mvd',
      },
      {
        id: 't4',
        type: 'news',
        category: 'news',
        title: 'Важное: новые правила доказательств',
        status: 'closed',
        server: null,
        authorId: 'ga1',
        authorNick: 'MainAdmin',
        authorRoles: ['ga'],
        createdAt: Date.now() - 86400000 * 3,
        updatedAt: Date.now() - 86400000 * 3,
        body: 'С 5 декабря доказательства принимаются только с датой и временем в кадре. Скриншоты без метаданных будут отклоняться.',
        replies: [],
        history: [],
        assignee: null,
        pinned: true,
      },
      {
        id: 't5',
        type: 'complaint_admin',
        category: 'server1_admin_complaints',
        title: 'Admin_X // Халатность',
        status: 'overdue',
        server: '1',
        authorId: 'u3',
        authorNick: 'Angry_Player',
        authorRoles: ['player'],
        createdAt: Date.now() - 86400000 * 2,
        updatedAt: Date.now() - 86400000 * 2,
        body: `Жалоба на администратора Admin_X.\nНе рассмотрел жалобу в срок 24 часа.\nСсылка на исходную жалобу: #t1`,
        replies: [],
        history: [
          { at: Date.now() - 86400000 * 2, by: 'system', action: 'created', status: 'open' },
          { at: Date.now() - 3600000, by: 'system', action: 'auto_overdue', status: 'overdue' },
        ],
        assignee: null,
        pinned: false,
      },
    ];

    const notifs = [
      { id: 'nf1', text: 'Новая жалоба: Ivan_Petrov // ДМ на площади', read: false, at: Date.now() - 3600000 * 5, topicId: 't1' },
      { id: 'nf2', text: 'Ваша жалоба взята в работу', read: false, at: Date.now() - 3600000 * 2, topicId: 't2' },
    ];

    DB.set('users', users);
    DB.set('news', news);
    DB.set('topics', topics);
    DB.set('notifs', notifs);
    DB.set('seeded', true);
  }

  // ========== STATE ==========
  let state = {
    user: null,
    currentScreen: 'home',
    history: [],
    currentCategory: null,
    currentTopicId: null,
    createType: null,
  };

  // ========== UTILS ==========
  function $(sel, root = document) { return root.querySelector(sel); }
  function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

  function haptic(type = 'light') {
    try { tg?.HapticFeedback?.impactOccurred(type); } catch {}
  }

  function toast(msg, type = '') {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast show ' + type;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function formatDate(ts) {
    const d = new Date(ts);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'только что';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' мин. назад';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' ч. назад';
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function highestRole(roles) {
    if (!roles || !roles.length) return ROLES.player;
    let best = ROLES.player;
    roles.forEach(r => {
      const role = ROLES[r] || ROLES.player;
      if (role.level > best.level) best = role;
    });
    return best;
  }

  function hasPerm(perm) {
    if (!state.user) return false;
    const roles = state.user.roles || ['player'];
    const allowed = PERMS[perm] || [];
    return roles.some(r => allowed.includes(r));
  }

  function getPrefixHtml(roles) {
    const r = highestRole(roles);
    return `<span class="prefix ${r.cls}">${r.prefix}</span>`;
  }

  // ========== NAVIGATION ==========
  function navigate(screen, push = true) {
    const screens = $$('.screen');
    const current = $(`.screen.active`);
    if (current && current.id !== 'screen-' + screen) {
      current.classList.remove('active');
      current.classList.add('slide-out');
      setTimeout(() => current.classList.remove('slide-out'), 320);
    }

    const next = $('#screen-' + screen);
    if (next) {
      next.classList.add('active');
      state.currentScreen = screen;
      if (push) state.history.push(screen);
    }

    // Header
    const titles = {
      home: 'Sakura Forum',
      forum: 'Разделы',
      category: state.currentCategory?.name || 'Раздел',
      topic: 'Тема',
      create: 'Создание',
      profile: 'Профиль',
      admin: 'Админ-панель',
      content: 'Информация',
      search: 'Поиск',
      notifs: 'Уведомления',
    };
    $('#headerTitle').textContent = titles[screen] || 'Sakura';

    const showBack = !['home', 'forum', 'profile', 'notifs'].includes(screen);
    $('#backBtn').classList.toggle('hidden', !showBack);

    // Tabs
    $$('.tab').forEach(t => {
      const tab = t.dataset.tab;
      t.classList.toggle('active', tab === screen || (screen === 'home' && tab === 'home') ||
        (['forum', 'category', 'topic'].includes(screen) && tab === 'forum'));
    });

    // FAB
    $('#fabCreate').style.display = screen === 'category' ? 'flex' : 'none';

    // Render
    renderScreen(screen);
  }

  function goBack() {
    haptic('light');
    if (state.history.length > 1) {
      state.history.pop();
      const prev = state.history[state.history.length - 1];
      navigate(prev, false);
    } else {
      navigate('home', false);
      state.history = ['home'];
    }
  }

  // ========== RENDER ==========
  function renderScreen(screen) {
    switch (screen) {
      case 'home': renderHome(); break;
      case 'forum': renderForum(); break;
      case 'category': renderCategory(); break;
      case 'topic': renderTopic(); break;
      case 'create': renderCreateForm(); break;
      case 'profile': renderProfile(); break;
      case 'admin': renderAdmin(); break;
      case 'content': break; // already set
      case 'search': break;
      case 'notifs': renderNotifs(); break;
    }
  }

  function renderHome() {
    const u = state.user;
    const role = highestRole(u.roles);
    $('#userAvatar').textContent = (u.nick || u.firstName || '?')[0].toUpperCase();
    $('#userName').textContent = u.nick || u.firstName || 'Игрок';
    $('#userRoleBadge').textContent = role.prefix;
    $('#userRoleBadge').className = 'role-badge ' + role.cls;

    // News
    const news = DB.get('news', []).slice(0, 3);
    $('#newsList').innerHTML = news.map((n, i) => `
      <div class="news-card" style="animation-delay:${i * 40}ms" data-news="${n.id}">
        <div class="nc-date">${formatDate(n.date)}</div>
        <div class="nc-title">${esc(n.title)}</div>
        <div class="nc-preview">${esc(n.body.slice(0, 100))}...</div>
      </div>
    `).join('');

    // Recent topics
    const topics = DB.get('topics', [])
      .filter(t => t.type !== 'news')
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5);
    $('#recentTopics').innerHTML = topics.length
      ? topics.map((t, i) => topicCardHtml(t, i)).join('')
      : '<div class="empty"><div class="empty-icon">📭</div><div class="empty-text">Пока нет тем</div></div>';

    bindTopicCards('#recentTopics');
  }

  function topicCardHtml(t, i = 0) {
    const st = STATUS[t.status] || STATUS.open;
    return `
      <div class="topic-card" style="animation-delay:${i * 35}ms" data-id="${t.id}">
        <div class="tc-top">
          <div class="tc-title">${esc(t.title)}</div>
          <span class="status-pill ${st.cls}">${st.label}</span>
        </div>
        <div class="tc-meta">
          <span>${getPrefixHtml(t.authorRoles)}${esc(t.authorNick)}</span>
          <span>${formatDate(t.createdAt)}</span>
          ${t.server ? `<span>С${t.server}</span>` : ''}
          ${t.replies?.length ? `<span>💬 ${t.replies.length}</span>` : ''}
        </div>
      </div>
    `;
  }

  function bindTopicCards(root) {
    $$(root + ' .topic-card').forEach(el => {
      el.onclick = () => {
        haptic('light');
        state.currentTopicId = el.dataset.id;
        navigate('topic');
      };
    });
  }

  function renderForum() {
    const structure = [
      {
        title: 'Глобальные',
        items: [
          { id: 'news', name: 'Новости проекта', icon: '📰', desc: 'Официальные новости', cat: 'news' },
          { id: 'rules', name: 'Правила проекта', icon: '📜', desc: 'Игровые и форумные правила', content: 'rules' },
          { id: 'help', name: 'Помощь новичкам + FAQ', icon: '❓', desc: 'Как пользоваться форумом', content: 'help' },
          { id: 'terms', name: 'RP-термины', icon: '📖', desc: 'ДМ, DB, PG, RDM и др.', content: 'terms' },
          { id: 'tech', name: 'Технический раздел', icon: '🔧', desc: 'Баги, лаунчер, донат', cat: 'tech' },
          { id: 'donate', name: 'Донат и покупки', icon: '💎', desc: 'Вопросы по донату', cat: 'donate' },
          { id: 'suggestions', name: 'Предложения', icon: '💡', desc: 'Идеи по улучшению', cat: 'suggestions' },
          { id: 'offtop', name: 'Общение / Оффтоп', icon: '💬', desc: 'Свободное общение', cat: 'offtop' },
        ],
      },
      {
        title: 'Сервера',
        items: SERVERS.flatMap(s => [
          { id: `s${s.id}_complaints`, name: `${s.name} — Жалобы на игроков`, icon: '⚠️', desc: 'Нарушения правил игроками', cat: `server${s.id}_complaints`, server: s.id },
          { id: `s${s.id}_admin`, name: `${s.name} — Жалобы на админ.`, icon: '🛡️', desc: 'На администрацию, ГА, ЗГА', cat: `server${s.id}_admin_complaints`, server: s.id },
          { id: `s${s.id}_apps`, name: `${s.name} — Заявления во фракции`, icon: '📝', desc: 'Подача заявлений', cat: `server${s.id}_apps`, server: s.id },
          { id: `s${s.id}_bl`, name: `${s.name} — Чёрные списки`, icon: '🚫', desc: 'ЧС фракций', cat: `server${s.id}_blacklist`, server: s.id },
          { id: `s${s.id}_info`, name: `${s.name} — Важная информация`, icon: '📌', desc: 'Закрепы сервера', cat: `server${s.id}_info`, server: s.id },
        ]),
      },
      {
        title: 'Фракции',
        items: FACTIONS.map(f => ({
          id: f.id,
          name: f.name,
          icon: f.icon,
          desc: 'Инфо, устав, набор, ЧС',
          cat: f.id + '_main',
          faction: f.id,
        })),
      },
    ];

    const topics = DB.get('topics', []);
    let html = '';
    structure.forEach(sec => {
      html += `<div class="forum-section"><div class="forum-section-title">${sec.title}</div>`;
      sec.items.forEach(item => {
        const count = item.cat ? topics.filter(t => t.category === item.cat && ['open', 'in_progress', 'overdue'].includes(t.status)).length : 0;
        html += `
          <div class="forum-item" data-item='${JSON.stringify(item).replace(/'/g, '&#39;')}'>
            <div class="fi-icon">${item.icon}</div>
            <div class="fi-info">
              <div class="fi-name">${item.name}</div>
              <div class="fi-desc">${item.desc}</div>
            </div>
            ${count ? `<div class="fi-count">${count}</div>` : ''}
          </div>
        `;
      });
      html += '</div>';
    });

    if (hasPerm('admin_panel')) {
      html += `<div class="forum-section"><div class="forum-section-title">Администрирование</div>
        <div class="forum-item" data-admin="1">
          <div class="fi-icon">⚙️</div>
          <div class="fi-info"><div class="fi-name">Админ-панель</div><div class="fi-desc">Жалобы, статусы, фильтры</div></div>
        </div>
      </div>`;
    }

    $('#forumNav').innerHTML = html;

    $$('#forumNav .forum-item').forEach(el => {
      el.onclick = () => {
        haptic('light');
        if (el.dataset.admin) {
          navigate('admin');
          return;
        }
        const item = JSON.parse(el.dataset.item);
        if (item.content) {
          showContent(item.content);
          return;
        }
        state.currentCategory = item;
        navigate('category');
      };
    });
  }

  function renderCategory() {
    const cat = state.currentCategory;
    if (!cat) return;
    $('#headerTitle').textContent = cat.name;

    let topics = DB.get('topics', []).filter(t => t.category === cat.cat);
    const statusF = $('#statusFilter')?.value || 'all';
    const serverF = $('#serverFilter')?.value || 'all';
    if (statusF !== 'all') topics = topics.filter(t => t.status === statusF);
    if (serverF !== 'all') topics = topics.filter(t => t.server === serverF);
    topics.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);

    $('#categoryTopics').innerHTML = topics.length
      ? topics.map((t, i) => topicCardHtml(t, i)).join('')
      : '<div class="empty"><div class="empty-icon">📭</div><div class="empty-text">В этом разделе пока нет тем</div></div>';

    bindTopicCards('#categoryTopics');

    $('#statusFilter').onchange = () => renderCategory();
    $('#serverFilter').onchange = () => renderCategory();
  }

  function renderTopic() {
    const topics = DB.get('topics', []);
    const t = topics.find(x => x.id === state.currentTopicId);
    if (!t) {
      $('#topicFull').innerHTML = '<div class="empty">Тема не найдена</div>';
      return;
    }

    const st = STATUS[t.status] || STATUS.open;
    const canReply = hasPerm('reply_complaint') || (t.type === 'application' && hasPerm('review_application')) || t.authorId === state.user.id;
    const canStatus = hasPerm('change_status');
    const canTake = canStatus && t.status === 'open';

    let historyHtml = '';
    if (t.history?.length) {
      historyHtml = `<div style="margin-top:14px"><div style="font-size:12px;color:var(--text3);margin-bottom:6px">История</div>
        ${t.history.map(h => `<div class="history-item">${formatDate(h.at)} — ${h.action === 'created' ? 'Создана' : h.action === 'status' ? 'Статус → ' + (STATUS[h.status]?.label || h.status) : h.action} ${h.by !== 'system' ? '(' + h.by + ')' : ''}</div>`).join('')}
      </div>`;
    }

    let repliesHtml = (t.replies || []).map(r => `
      <div class="reply ${r.internal ? 'reply-internal' : ''}">
        ${r.internal ? '<div class="reply-label">Внутренний комментарий</div>' : ''}
        <div class="reply-head">
          <span class="reply-author">${getPrefixHtml(r.authorRoles)}${esc(r.authorNick)}</span>
          <span class="reply-date">${formatDate(r.createdAt)}</span>
        </div>
        <div class="reply-body">${esc(r.body)}</div>
      </div>
    `).join('');

    let actions = '';
    if (canTake) {
      actions += `<button class="btn btn-primary" id="btnTake">Взять в работу</button>`;
    }
    if (canStatus) {
      actions += `<button class="btn btn-secondary" id="btnStatus">Сменить статус</button>`;
      actions += `<button class="btn btn-secondary" id="btnQuickReply">Шаблоны ответов</button>`;
    }
    if (canReply && t.status !== 'closed') {
      actions += `<button class="btn btn-primary" id="btnReply">Ответить</button>`;
    }

    $('#topicFull').innerHTML = `
      <div class="tf-header">
        <div class="tf-title">${esc(t.title)}</div>
        <div class="tf-meta">
          <span class="status-pill ${st.cls}">${st.label}</span>
          <span>${getPrefixHtml(t.authorRoles)}${esc(t.authorNick)}</span>
          <span>${formatDate(t.createdAt)}</span>
          ${t.server ? `<span>Сервер ${t.server}</span>` : ''}
          ${t.assignee ? `<span>В работе: ${t.assignee}</span>` : ''}
        </div>
        <div class="tf-body">${esc(t.body)}</div>
        <div class="tf-actions">${actions}</div>
        ${historyHtml}
      </div>
      <div class="replies">${repliesHtml || '<div class="empty" style="padding:20px"><div class="empty-text">Ответов пока нет</div></div>'}</div>
    `;

    $('#btnTake')?.addEventListener('click', () => {
      haptic('medium');
      changeTopicStatus(t.id, 'in_progress', state.user.id);
      toast('Тема взята в работу', 'success');
      renderTopic();
    });

    $('#btnStatus')?.addEventListener('click', () => openStatusSheet(t));
    $('#btnQuickReply')?.addEventListener('click', () => openQuickReplies(t));
    $('#btnReply')?.addEventListener('click', () => openReplySheet(t));
  }

  function changeTopicStatus(id, status, assignee) {
    const topics = DB.get('topics', []);
    const t = topics.find(x => x.id === id);
    if (!t) return;
    t.status = status;
    t.updatedAt = Date.now();
    if (assignee) t.assignee = assignee;
    t.history = t.history || [];
    t.history.push({ at: Date.now(), by: state.user.id, action: 'status', status });
    DB.set('topics', topics);

    // Notify author
    if (t.authorId !== state.user.id) {
      const notifs = DB.get('notifs', []);
      notifs.unshift({
        id: 'nf' + Date.now(),
        text: `Статус вашей темы изменён: ${STATUS[status]?.label || status}`,
        read: false,
        at: Date.now(),
        topicId: id,
      });
      DB.set('notifs', notifs);
      updateNotifBadge();
    }
  }

  // ========== CREATE FORMS ==========
  const TEMPLATES = {
    complaint_player: {
      title: 'Жалоба на игрока',
      fields: [
        { name: 'violator', label: 'Ник нарушителя', req: true, placeholder: 'Ivan_Petrov' },
        { name: 'server', label: 'Сервер', req: true, type: 'select', options: SERVERS.map(s => ({ v: s.id, t: s.name })) },
        { name: 'datetime', label: 'Дата и время нарушения', req: true, placeholder: '07.12.2026, 18:30' },
        { name: 'place', label: 'Место', req: false, placeholder: 'Площадь у мэрии' },
        { name: 'essence', label: 'Суть нарушения', req: true, type: 'textarea', placeholder: 'Опишите, что произошло' },
        { name: 'proof', label: 'Доказательства (ссылки)', req: true, type: 'textarea', placeholder: 'https://... видео/скрины с датой и временем' },
        { name: 'extra', label: 'Дополнительно', req: false, type: 'textarea' },
      ],
      buildTitle: (d) => `${d.violator} // ${d.essence.slice(0, 40)}`,
      buildBody: (d, u) => `Ник нарушителя: ${d.violator}
Сервер: ${d.server}
Дата и время: ${d.datetime}
Место: ${d.place || '—'}

Суть: ${d.essence}

Доказательства:
${d.proof}

${d.extra ? 'Дополнительно:\n' + d.extra : ''}

---
Автор: ${u.nick} | Сервер профиля: ${u.server || '—'}`,
    },
    complaint_admin: {
      title: 'Жалоба на администрацию',
      fields: [
        { name: 'admin_nick', label: 'Ник администратора', req: true },
        { name: 'server', label: 'Сервер', req: true, type: 'select', options: SERVERS.map(s => ({ v: s.id, t: s.name })) },
        { name: 'datetime', label: 'Дата и время', req: true },
        { name: 'essence', label: 'Суть жалобы', req: true, type: 'textarea' },
        { name: 'proof', label: 'Доказательства', req: true, type: 'textarea' },
      ],
      buildTitle: (d) => `${d.admin_nick} // ${d.essence.slice(0, 40)}`,
      buildBody: (d, u) => `Ник администратора: ${d.admin_nick}
Сервер: ${d.server}
Дата: ${d.datetime}

Суть: ${d.essence}

Доказательства:
${d.proof}

---
Автор: ${u.nick}`,
    },
    application_faction: {
      title: 'Заявление во фракцию',
      fields: [
        { name: 'faction', label: 'Фракция', req: true, type: 'select', options: FACTIONS.map(f => ({ v: f.id, t: f.name })) },
        { name: 'server', label: 'Сервер', req: true, type: 'select', options: SERVERS.map(s => ({ v: s.id, t: s.name })) },
        { name: 'age', label: 'Возраст', req: true, placeholder: '18' },
        { name: 'exp', label: 'Опыт в RP', req: true, type: 'textarea', placeholder: 'Сколько играете, на каких проектах' },
        { name: 'why', label: 'Почему хотите вступить', req: true, type: 'textarea' },
        { name: 'ready', label: 'Готовность к собеседованию', req: true, type: 'select', options: [{ v: 'Да', t: 'Да' }, { v: 'Нет', t: 'Нет' }] },
      ],
      buildTitle: (d, u) => `Заявление в ${FACTIONS.find(f => f.id === d.faction)?.name || d.faction} — ${u.nick}`,
      buildBody: (d, u) => `Ник: ${u.nick}
Сервер: ${d.server}
Возраст: ${d.age}
Опыт в RP: ${d.exp}
Почему хочу: ${d.why}
Готовность к собеседованию: ${d.ready}`,
    },
    application_family: {
      title: 'Заявление в семью / ОПГ',
      fields: [
        { name: 'org', label: 'Организация', req: true, placeholder: 'Название семьи/ОПГ' },
        { name: 'server', label: 'Сервер', req: true, type: 'select', options: SERVERS.map(s => ({ v: s.id, t: s.name })) },
        { name: 'age', label: 'Возраст', req: true },
        { name: 'exp', label: 'Опыт', req: true, type: 'textarea' },
        { name: 'why', label: 'Почему хотите вступить', req: true, type: 'textarea' },
      ],
      buildTitle: (d, u) => `Заявление в ${d.org} — ${u.nick}`,
      buildBody: (d, u) => `Ник: ${u.nick}\nСервер: ${d.server}\nВозраст: ${d.age}\nОпыт: ${d.exp}\nПочему: ${d.why}`,
    },
    suggestion: {
      title: 'Предложение по улучшению',
      fields: [
        { name: 'title', label: 'Краткий заголовок', req: true },
        { name: 'desc', label: 'Описание идеи', req: true, type: 'textarea' },
      ],
      buildTitle: (d) => d.title,
      buildBody: (d) => d.desc,
    },
    appeal: {
      title: 'Апелляция / Обжалование наказания',
      fields: [
        { name: 'server', label: 'Сервер', req: true, type: 'select', options: SERVERS.map(s => ({ v: s.id, t: s.name })) },
        { name: 'punishment', label: 'Какое наказание', req: true, placeholder: 'Бан / Варн / Mute' },
        { name: 'admin', label: 'Кто выдал', req: true },
        { name: 'datetime', label: 'Дата наказания', req: true },
        { name: 'reason', label: 'Почему считаете наказание несправедливым', req: true, type: 'textarea' },
        { name: 'proof', label: 'Доказательства', req: true, type: 'textarea' },
      ],
      buildTitle: (d) => `Апелляция — ${d.punishment}`,
      buildBody: (d, u) => `Сервер: ${d.server}
Наказание: ${d.punishment}
Выдал: ${d.admin}
Дата: ${d.datetime}

Причина апелляции: ${d.reason}

Доказательства:
${d.proof}

---
Автор: ${u.nick}`,
    },
  };

  function renderCreateForm() {
    const type = state.createType || 'complaint_player';
    const tpl = TEMPLATES[type];
    if (!tpl) return;

    let fieldsHtml = tpl.fields.map(f => {
      if (f.type === 'select') {
        return `<div class="form-group" data-field="${f.name}">
          <label class="form-label">${f.label}${f.req ? ' <span class="req">*</span>' : ''}</label>
          <select class="form-select" name="${f.name}">
            <option value="">— выберите —</option>
            ${f.options.map(o => `<option value="${o.v}">${o.t}</option>`).join('')}
          </select>
          <div class="form-error">Обязательное поле</div>
        </div>`;
      }
      if (f.type === 'textarea') {
        return `<div class="form-group" data-field="${f.name}">
          <label class="form-label">${f.label}${f.req ? ' <span class="req">*</span>' : ''}</label>
          <textarea class="form-textarea" name="${f.name}" placeholder="${f.placeholder || ''}"></textarea>
          <div class="form-error">Обязательное поле</div>
        </div>`;
      }
      return `<div class="form-group" data-field="${f.name}">
        <label class="form-label">${f.label}${f.req ? ' <span class="req">*</span>' : ''}</label>
        <input class="form-input" name="${f.name}" placeholder="${f.placeholder || ''}" value="${f.name === 'server' && state.user.server ? state.user.server : ''}">
        <div class="form-error">Обязательное поле</div>
      </div>`;
    }).join('');

    // Pre-fill nick info
    const u = state.user;
    $('#createFormWrap').innerHTML = `
      <div class="template-tabs" id="tplTabs">
        ${Object.entries(TEMPLATES).map(([k, v]) => `
          <button class="template-tab ${k === type ? 'active' : ''}" data-type="${k}">${v.title}</button>
        `).join('')}
      </div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:12px">
        Автор: <b>${esc(u.nick)}</b> · Сервер профиля: ${u.server || 'не указан'}
      </div>
      <form id="createForm">
        ${fieldsHtml}
        <button type="submit" class="btn btn-primary" style="width:100%;margin-top:8px;padding:13px">Отправить</button>
      </form>
    `;

    $$('#tplTabs .template-tab').forEach(btn => {
      btn.onclick = () => {
        state.createType = btn.dataset.type;
        renderCreateForm();
      };
    });

    $('#createForm').onsubmit = (e) => {
      e.preventDefault();
      submitCreateForm(type, tpl);
    };
  }

  function submitCreateForm(type, tpl) {
    const form = $('#createForm');
    const data = {};
    let valid = true;

    tpl.fields.forEach(f => {
      const group = form.querySelector(`[data-field="${f.name}"]`);
      const input = group.querySelector('input, select, textarea');
      const val = (input.value || '').trim();
      data[f.name] = val;
      if (f.req && !val) {
        group.classList.add('has-error');
        valid = false;
      } else {
        group.classList.remove('has-error');
      }
    });

    if (!valid) {
      toast('Заполните обязательные поля', 'error');
      haptic('medium');
      return;
    }

    // Auto-check title format for complaints
    if (type.startsWith('complaint') && data.proof && !data.proof.includes('http') && !data.proof.includes('.')) {
      toast('Добавьте ссылку на доказательства', 'error');
      return;
    }

    const u = state.user;
    const title = tpl.buildTitle(data, u);
    const body = tpl.buildBody(data, u);
    const id = 't' + Date.now();

    let category = 'suggestions';
    let topicType = type;
    if (type === 'complaint_player') {
      category = `server${data.server}_complaints`;
      topicType = 'complaint_player';
    } else if (type === 'complaint_admin') {
      category = `server${data.server}_admin_complaints`;
      topicType = 'complaint_admin';
    } else if (type === 'application_faction') {
      category = data.faction + '_apps';
      topicType = 'application';
    } else if (type === 'application_family') {
      category = 'families_apps';
      topicType = 'application';
    } else if (type === 'appeal') {
      category = `server${data.server}_complaints`;
      topicType = 'appeal';
    }

    const topic = {
      id,
      type: topicType,
      category,
      title,
      status: 'open',
      server: data.server || u.server || null,
      authorId: u.id,
      authorNick: u.nick,
      authorRoles: u.roles,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      body,
      replies: [],
      history: [{ at: Date.now(), by: 'system', action: 'created', status: 'open' }],
      assignee: null,
      pinned: false,
      faction: data.faction || null,
    };

    const topics = DB.get('topics', []);
    topics.unshift(topic);
    DB.set('topics', topics);

    // Notify admins
    const notifs = DB.get('notifs', []);
    notifs.unshift({
      id: 'nf' + Date.now(),
      text: `Новая тема: ${title.slice(0, 50)}`,
      read: false,
      at: Date.now(),
      topicId: id,
    });
    DB.set('notifs', notifs);
    updateNotifBadge();

    haptic('medium');
    toast('Тема создана', 'success');
    try { tg?.HapticFeedback?.notificationOccurred('success'); } catch {}

    state.currentTopicId = id;
    navigate('topic');
  }

  // ========== SHEETS ==========
  function openSheet(html) {
    $('#sheetContent').innerHTML = html;
    $('#overlay').classList.remove('hidden');
    $('#bottomSheet').classList.remove('hidden');
    requestAnimationFrame(() => {
      $('#overlay').classList.add('show');
      $('#bottomSheet').classList.add('show');
    });
  }

  function closeSheet() {
    $('#overlay').classList.remove('show');
    $('#bottomSheet').classList.remove('show');
    setTimeout(() => {
      $('#overlay').classList.add('hidden');
      $('#bottomSheet').classList.add('hidden');
    }, 300);
  }

  function openStatusSheet(t) {
    const opts = Object.values(STATUS).map(s => `
      <div class="sheet-option" data-status="${s.id}">
        <span class="status-pill ${s.cls}">${s.label}</span>
      </div>
    `).join('');
    openSheet(`<div class="sheet-title">Сменить статус</div>${opts}`);
    $$('#sheetContent .sheet-option').forEach(el => {
      el.onclick = () => {
        changeTopicStatus(t.id, el.dataset.status);
        closeSheet();
        toast('Статус изменён', 'success');
        haptic('medium');
        renderTopic();
      };
    });
  }

  function openQuickReplies(t) {
    const presets = [
      { name: 'Принято в работу', text: 'Здравствуйте!\n\nВаша жалоба принята в работу. Ожидайте решения.\n\nПриятной игры!' },
      { name: 'Отклонено — нет доказательств', text: 'Здравствуйте!\n\nВаша жалоба отклонена: отсутствуют доказательства с датой и временем (или доказательства не от первого лица).\n\nПриятной игры!' },
      { name: 'Отклонено — не по форме', text: 'Здравствуйте!\n\nЖалоба отклонена: оформлена не по форме / отсутствуют обязательные поля.\n\nОзнакомьтесь с правилами оформления и подайте повторно.\n\nПриятной игры!' },
      { name: 'Одобрено — выдан варн', text: 'Здравствуйте!\n\nЖалоба одобрена. Нарушителю выдан предупреждение (варн).\n\nСпасибо за обращение. Приятной игры!' },
      { name: 'Одобрено — бан', text: 'Здравствуйте!\n\nЖалоба одобрена. Нарушителю выдан бан.\n\nПриятной игры!' },
      { name: 'Требуются доп. доказательства', text: 'Здравствуйте!\n\nДля рассмотрения необходимы дополнительные доказательства (видео/скрины с датой и временем).\n\nОжидаем в течение 24 часов.\n\nПриятной игры!' },
    ];
    openSheet(`<div class="sheet-title">Шаблоны ответов</div>
      ${presets.map((p, i) => `<div class="sheet-option" data-i="${i}">${p.name}</div>`).join('')}`);
    $$('#sheetContent .sheet-option').forEach(el => {
      el.onclick = () => {
        const p = presets[+el.dataset.i];
        closeSheet();
        openReplySheet(t, p.text);
      };
    });
  }

  function openReplySheet(t, presetText = '') {
    openSheet(`
      <div class="sheet-title">Ответ в теме</div>
      <div class="form-group">
        <textarea class="form-textarea" id="replyText" rows="6" placeholder="Текст ответа...">${esc(presetText)}</textarea>
      </div>
      ${hasPerm('change_status') ? `
        <div class="form-group">
          <label class="form-label"><input type="checkbox" id="replyInternal"> Внутренний комментарий (только для администрации)</label>
        </div>
      ` : ''}
      <button class="btn btn-primary" style="width:100%" id="sendReply">Отправить</button>
    `);
    $('#sendReply').onclick = () => {
      const text = $('#replyText').value.trim();
      if (!text) { toast('Введите текст', 'error'); return; }
      const internal = $('#replyInternal')?.checked || false;
      const topics = DB.get('topics', []);
      const topic = topics.find(x => x.id === t.id);
      if (!topic) return;
      topic.replies = topic.replies || [];
      topic.replies.push({
        id: 'r' + Date.now(),
        authorId: state.user.id,
        authorNick: state.user.nick,
        authorRoles: state.user.roles,
        body: text,
        createdAt: Date.now(),
        internal,
      });
      topic.updatedAt = Date.now();
      DB.set('topics', topics);

      if (!internal && topic.authorId !== state.user.id) {
        const notifs = DB.get('notifs', []);
        notifs.unshift({
          id: 'nf' + Date.now(),
          text: `Новый ответ в теме: ${topic.title.slice(0, 40)}`,
          read: false,
          at: Date.now(),
          topicId: t.id,
        });
        DB.set('notifs', notifs);
        updateNotifBadge();
      }

      closeSheet();
      haptic('medium');
      toast('Ответ отправлен', 'success');
      try { tg?.HapticFeedback?.notificationOccurred('success'); } catch {}
      renderTopic();
    };
  }

  // ========== PROFILE ==========
  function renderProfile() {
    const u = state.user;
    const role = highestRole(u.roles);
    $('#profileCard').innerHTML = `
      <div class="profile-avatar">${(u.nick || '?')[0].toUpperCase()}</div>
      <div class="profile-name">${esc(u.nick || u.firstName)}</div>
      <div class="profile-roles">
        ${(u.roles || ['player']).map(r => {
          const rr = ROLES[r] || ROLES.player;
          return `<span class="role-badge ${rr.cls}">${rr.prefix}</span>`;
        }).join('')}
      </div>
      <div class="profile-field"><span class="label">Telegram</span><span>${esc(u.username ? '@' + u.username : '—')}</span></div>
      <div class="profile-field"><span class="label">Игровой ник</span><span>${esc(u.nick || '—')}</span></div>
      <div class="profile-field"><span class="label">Сервер</span><span>${u.server ? 'Сервер ' + u.server : '—'}</span></div>
      <div class="profile-field"><span class="label">Фракция</span><span>${u.faction ? (FACTIONS.find(f => f.id === u.faction)?.name || u.faction) : '—'}</span></div>
      <div class="profile-actions">
        <button class="btn btn-secondary" id="btnEditProfile">Редактировать профиль</button>
        ${hasPerm('admin_panel') ? '<button class="btn btn-primary" id="btnGoAdmin">Админ-панель</button>' : ''}
      </div>
    `;
    $('#btnEditProfile').onclick = () => openEditProfile();
    $('#btnGoAdmin')?.addEventListener('click', () => navigate('admin'));
  }

  function openEditProfile() {
    const u = state.user;
    openSheet(`
      <div class="sheet-title">Игровой профиль</div>
      <div class="form-group">
        <label class="form-label">Игровой ник <span class="req">*</span></label>
        <input class="form-input" id="editNick" value="${esc(u.nick || '')}" placeholder="Your_Nick">
      </div>
      <div class="form-group">
        <label class="form-label">Сервер</label>
        <select class="form-select" id="editServer">
          <option value="">— не указан —</option>
          ${SERVERS.map(s => `<option value="${s.id}" ${u.server === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-primary" style="width:100%" id="saveProfile">Сохранить</button>
    `);
    $('#saveProfile').onclick = () => {
      const nick = $('#editNick').value.trim();
      if (!nick) { toast('Укажите ник', 'error'); return; }
      u.nick = nick;
      u.server = $('#editServer').value || null;
      const users = DB.get('users', {});
      users[u.id] = u;
      DB.set('users', users);
      state.user = u;
      closeSheet();
      toast('Профиль сохранён', 'success');
      renderProfile();
      renderHome();
    };
  }

  // ========== ADMIN ==========
  function renderAdmin() {
    if (!hasPerm('admin_panel')) {
      $('#adminStats').innerHTML = '<div class="empty">Нет доступа</div>';
      return;
    }
    const topics = DB.get('topics', []).filter(t => ['complaint_player', 'complaint_admin', 'application', 'appeal'].includes(t.type));
    const open = topics.filter(t => t.status === 'open').length;
    const progress = topics.filter(t => t.status === 'in_progress').length;
    const overdue = topics.filter(t => t.status === 'overdue').length;

    $('#adminStats').innerHTML = `
      <div class="stat-card stat-open"><div class="stat-num">${open}</div><div class="stat-label">Открытые</div></div>
      <div class="stat-card stat-progress"><div class="stat-num">${progress}</div><div class="stat-label">В работе</div></div>
      <div class="stat-card stat-overdue"><div class="stat-num">${overdue}</div><div class="stat-label">Просрочено</div></div>
    `;

    let filtered = topics;
    const sf = $('#adminStatusFilter')?.value || 'all';
    const tf = $('#adminTypeFilter')?.value || 'all';
    if (sf === 'open') filtered = filtered.filter(t => t.status === 'open');
    else if (sf === 'in_progress') filtered = filtered.filter(t => t.status === 'in_progress');
    else if (sf === 'overdue') filtered = filtered.filter(t => t.status === 'overdue');
    if (tf !== 'all') filtered = filtered.filter(t => t.type === tf || (tf === 'complaint_player' && t.type === 'complaint_player'));

    filtered.sort((a, b) => b.updatedAt - a.updatedAt);
    $('#adminTopics').innerHTML = filtered.length
      ? filtered.map((t, i) => topicCardHtml(t, i)).join('')
      : '<div class="empty"><div class="empty-text">Нет жалоб по фильтру</div></div>';
    bindTopicCards('#adminTopics');

    $('#adminStatusFilter').onchange = () => renderAdmin();
    $('#adminTypeFilter').onchange = () => renderAdmin();
  }

  // ========== NOTIFS ==========
  function renderNotifs() {
    const notifs = DB.get('notifs', []);
    $('#notifsList').innerHTML = notifs.length
      ? notifs.map(n => `
        <div class="topic-card" data-topic="${n.topicId || ''}" style="opacity:${n.read ? 0.6 : 1}">
          <div class="tc-title" style="font-size:14px">${esc(n.text)}</div>
          <div class="tc-meta"><span>${formatDate(n.at)}</span></div>
        </div>
      `).join('')
      : '<div class="empty"><div class="empty-icon">🔔</div><div class="empty-text">Нет уведомлений</div></div>';

    // Mark read
    notifs.forEach(n => n.read = true);
    DB.set('notifs', notifs);
    updateNotifBadge();

    $$('#notifsList .topic-card').forEach(el => {
      el.onclick = () => {
        if (el.dataset.topic) {
          state.currentTopicId = el.dataset.topic;
          navigate('topic');
        }
      };
    });
  }

  function updateNotifBadge() {
    const notifs = DB.get('notifs', []).filter(n => !n.read);
    const badge = $('#notifBadge');
    if (notifs.length) {
      badge.textContent = notifs.length > 9 ? '9+' : notifs.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // ========== CONTENT PAGES ==========
  const CONTENT = {
    rules: `
      <h1>Правила проекта и форума</h1>
      <h2>1. Общие положения</h2>
      <p>Форум Sakura Mobile RP — официальная площадка для жалоб, заявлений, общения и получения информации по проекту.</p>
      <p>Регистрируясь и используя форум, вы соглашаетесь с данными правилами.</p>

      <h2>2. Правила оформления тем</h2>
      <ul>
        <li>Заголовок жалобы: <b>Ник // Суть</b> (например: Ivan_Petrov // ДМ на площади)</li>
        <li>Обязательные поля: ник нарушителя, сервер, дата/время, доказательства, описание</li>
        <li>Доказательства — только от первого лица, со скрином/видео с датой и временем</li>
        <li>Срок подачи жалобы: 72 часа с момента нарушения (для банов/варнов — до 7 дней)</li>
        <li>Жалоба пишется строго в раздел того сервера, где произошло нарушение</li>
        <li>Дублирование жалоб запрещено</li>
        <li>Оффтоп, флуд, темы не по форме — отклоняются без рассмотрения</li>
      </ul>

      <h2>3. Правила рассмотрения жалоб</h2>
      <ul>
        <li>Жалоба должна быть рассмотрена в течение 24 часов</li>
        <li>Если не рассмотрена — можно подать жалобу на халатность вышестоящему (ГА)</li>
        <li>Администратор при ответе обязан: поприветствовать, указать суть, вынести вердикт, пожелать приятной игры</li>
        <li>Ответы должны быть развёрнутыми — нельзя просто «отклонено»</li>
      </ul>

      <h2>4. Статусы тем</h2>
      <ul>
        <li><b>Открыта</b> — ожидает рассмотрения</li>
        <li><b>На рассмотрении</b> — взята модератором</li>
        <li><b>Требуются доп. доказательства</b> — нужен доп. материал</li>
        <li><b>Решена</b> — одобрена, наказание выдано</li>
        <li><b>Отклонена</b> — не удовлетворена</li>
        <li><b>Закрыта</b> — обсуждение завершено</li>
        <li><b>Просрочена</b> — не рассмотрена за 24 часа</li>
      </ul>

      <h2>5. Запрещено</h2>
      <ul>
        <li>Оскорбления, токсичность, провокации</li>
        <li>Публикация личных данных (доксинг)</li>
        <li>Реклама сторонних проектов</li>
        <li>Обход банов / мультиаккаунты для обхода ограничений</li>
        <li>Флуд и создание бессмысленных тем</li>
      </ul>

      <h2>6. Наказания на форуме</h2>
      <p>За нарушение правил форума: предупреждение, мут, бан форума, передача информации игровой администрации.</p>
    `,
    help: `
      <h1>Помощь и FAQ</h1>
      <h2>Как пользоваться мини-приложением</h2>
      <ol>
        <li>Откройте Mini App через кнопку меню бота</li>
        <li>Заполните игровой профиль (ник + сервер) в разделе «Профиль»</li>
        <li>Для жалобы: Главная → Жалоба или Форум → нужный сервер → создать</li>
        <li>Заполните все обязательные поля по шаблону</li>
        <li>Прикрепляйте ссылки на доказательства (YouTube, Google Drive, imgur и т.д.)</li>
        <li>Следите за статусом темы и уведомлениями</li>
      </ol>

      <h2>Частые вопросы</h2>
      <h3>Сколько ждать ответа на жалобу?</h3>
      <p>До 24 часов. Если дольше — можно пожаловаться на халатность ГА.</p>

      <h3>Какие доказательства принимаются?</h3>
      <p>Видео или скриншоты от первого лица с видимой датой и временем. Скриншоты чата без контекста — слабые доказательства.</p>

      <h3>Можно ли жаловаться на администратора?</h3>
      <p>Да, в разделе «Жалобы на администрацию» соответствующего сервера.</p>

      <h3>Как подать заявление во фракцию?</h3>
      <p>Форум → Заявления во фракции / или быстрая кнопка «Заявление» → выбрать фракцию и заполнить форму.</p>

      <h3>Где правила сервера?</h3>
      <p>Раздел «Правила проекта» и закреплённые темы в «Важная информация» каждого сервера.</p>
    `,
    terms: `
      <h1>RP-термины</h1>
      <div class="term"><strong>IC</strong> — In Character. Всё, что происходит от лица персонажа.</div>
      <div class="term"><strong>OOC</strong> — Out Of Character. Внеигровое общение (чат /b и т.п.).</div>
      <div class="term"><strong>DM</strong> — DeathMatch. Убийство без веской RP-причины.</div>
      <div class="term"><strong>DB</strong> — DriveBy. Стрельба из транспорта / наезд без RP.</div>
      <div class="term"><strong>RDM</strong> — Random DeathMatch. Случайное убийство.</div>
      <div class="term"><strong>VDM</strong> — Vehicle DeathMatch. Убийство транспортом.</div>
      <div class="term"><strong>PG</strong> — PowerGaming. Принуждение к действиям, невозможным в RP; использование знаний/сил сверх разумного.</div>
      <div class="term"><strong>MG</strong> — MetaGaming. Использование OOC-информации в IC.</div>
      <div class="term"><strong>SK</strong> — Spawn Kill. Убийство сразу после появления.</div>
      <div class="term"><strong>TK</strong> — Team Kill. Убийство союзника.</div>
      <div class="term"><strong>NonRP</strong> — Поведение, ломающее ролевую атмосферу.</div>
      <div class="term"><strong>FearRP</strong> — Отсутствие страха за жизнь персонажа в опасных ситуациях.</div>
      <div class="term"><strong>CK</strong> — Character Kill. Полное уничтожение персонажа (по правилам проекта).</div>
      <div class="term"><strong>PK</strong> — Player Kill. Обычная смерть персонажа.</div>
      <div class="term"><strong>FRP</strong> — Fail RP. Провал ролевой ситуации.</div>
      <div class="term"><strong>BunnyHop / BH</strong> — Постоянные прыжки в бою для усложнения прицеливания (часто запрещено).</div>
      <div class="term"><strong>Revenge Kill</strong> — Убийство из мести после смерти без новой RP-причины.</div>
    `,
  };

  function showContent(key) {
    const html = CONTENT[key];
    if (!html) return;
    $('#contentPage').innerHTML = html;
    navigate('content');
  }

  // ========== SEARCH ==========
  function doSearch(q) {
    q = q.trim().toLowerCase();
    if (!q) {
      $('#searchResults').innerHTML = '';
      return;
    }
    const topics = DB.get('topics', []).filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.body.toLowerCase().includes(q) ||
      t.authorNick.toLowerCase().includes(q)
    );
    $('#searchResults').innerHTML = topics.length
      ? topics.map((t, i) => topicCardHtml(t, i)).join('')
      : '<div class="empty"><div class="empty-text">Ничего не найдено</div></div>';
    bindTopicCards('#searchResults');
  }

  // ========== INIT USER ==========
  function initUser() {
    let tgUser = null;
    try {
      tgUser = tg?.initDataUnsafe?.user;
    } catch {}

    const users = DB.get('users', {});
    let user;

    if (tgUser?.id) {
      const key = String(tgUser.id);
      user = users[key];
      if (!user) {
        user = {
          id: key,
          tgId: tgUser.id,
          username: tgUser.username || '',
          firstName: tgUser.first_name || '',
          lastName: tgUser.last_name || '',
          nick: tgUser.username || tgUser.first_name || 'Player_' + tgUser.id,
          server: null,
          roles: ['player'],
          faction: null,
          createdAt: Date.now(),
        };
        // Demo: give mod role to specific IDs if needed — left as player
        users[key] = user;
        DB.set('users', users);
      } else {
        // Update TG data
        user.username = tgUser.username || user.username;
        user.firstName = tgUser.first_name || user.firstName;
      }
    } else {
      // Demo mode outside Telegram
      user = users.demo || {
        id: 'demo',
        tgId: 0,
        username: 'demo',
        firstName: 'Демо',
        nick: 'Sakura_Player',
        server: '1',
        roles: ['mod', 'player'], // demo with mod rights
        faction: null,
        createdAt: Date.now(),
      };
      users.demo = user;
      DB.set('users', users);
    }

    state.user = user;
  }

  // ========== AUTO OVERDUE ==========
  function checkOverdue() {
    const topics = DB.get('topics', []);
    let changed = false;
    const now = Date.now();
    topics.forEach(t => {
      if (t.status === 'open' && now - t.createdAt > 86400000) {
        t.status = 'overdue';
        t.history = t.history || [];
        t.history.push({ at: now, by: 'system', action: 'auto_overdue', status: 'overdue' });
        changed = true;
      }
    });
    if (changed) DB.set('topics', topics);
  }

  // ========== ESC ==========
  function esc(s) {
    if (!s) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ========== EVENTS ==========
  function bindEvents() {
    $('#backBtn').onclick = goBack;

    $$('.tab').forEach(tab => {
      tab.onclick = () => {
        haptic('light');
        const t = tab.dataset.tab;
        if (t === 'create-quick') {
          openCreateChooser();
          return;
        }
        if (t === 'home' || t === 'forum' || t === 'profile' || t === 'notifs') {
          state.history = [t];
          navigate(t, false);
        }
      };
    });

    $$('.qa-btn').forEach(btn => {
      btn.onclick = () => {
        haptic('light');
        const a = btn.dataset.action;
        if (a === 'create-complaint') {
          state.createType = 'complaint_player';
          navigate('create');
        } else if (a === 'create-application') {
          state.createType = 'application_faction';
          navigate('create');
        } else if (a === 'rules') {
          showContent('rules');
        } else if (a === 'help') {
          showContent('help');
        }
      };
    });

    $('[data-nav="news"]')?.addEventListener('click', () => {
      state.currentCategory = { id: 'news', name: 'Новости', cat: 'news' };
      navigate('category');
    });

    $('#searchBtn').onclick = () => {
      haptic('light');
      navigate('search');
      setTimeout(() => $('#searchInput')?.focus(), 300);
    };

    $('#searchInput')?.addEventListener('input', (e) => doSearch(e.target.value));

    $('#fabCreate').onclick = () => {
      haptic('light');
      openCreateChooser();
    };

    $('#overlay').onclick = closeSheet;
  }

  function openCreateChooser() {
    openSheet(`
      <div class="sheet-title">Создать тему</div>
      ${Object.entries(TEMPLATES).map(([k, v]) => `
        <div class="sheet-option" data-type="${k}">${v.title}</div>
      `).join('')}
    `);
    $$('#sheetContent .sheet-option').forEach(el => {
      el.onclick = () => {
        state.createType = el.dataset.type;
        closeSheet();
        navigate('create');
      };
    });
  }

  // ========== BOOT ==========
  function boot() {
    seedIfEmpty();
    initUser();
    checkOverdue();
    bindEvents();
    updateNotifBadge();

    setTimeout(() => {
      $('#splash').classList.add('hide');
      setTimeout(() => {
        $('#splash').classList.add('hidden');
        $('#main').classList.remove('hidden');
        state.history = ['home'];
        navigate('home', false);
      }, 400);
    }, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
