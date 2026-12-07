/**
 * Sakura Mobile RP Forum — Backend
 * Node 20 + Express + better-sqlite3 + grammY
 * Готово к деплою на bothost.ru / Hostbot (image: node:20)
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const { Bot, InlineKeyboard } = require('grammy');

// ========== CONFIG ==========
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://bot-1796680780-7591-xeedhack-xeedhack837.bothost.tech';
const ADMIN_IDS = (process.env.ADMIN_IDS || '').split(',').map(s => s.trim()).filter(Boolean);

if (!BOT_TOKEN) {
  console.warn('[WARN] BOT_TOKEN не задан. Бот не запустится, API будет работать.');
}
console.log('[config] WEBAPP_URL =', WEBAPP_URL);
console.log('[config] PORT =', PORT);

// ========== DB ==========
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
const dbPath = process.env.DB_PATH || path.join(dataDir, 'sakura.db');
try { require('fs').mkdirSync(dataDir, { recursive: true }); } catch {}
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    tg_id INTEGER UNIQUE,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    nick TEXT,
    server TEXT,
    roles TEXT DEFAULT '["player"]',
    faction TEXT,
    created_at INTEGER,
    updated_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY,
    type TEXT,
    category TEXT,
    title TEXT,
    status TEXT DEFAULT 'open',
    server TEXT,
    author_id TEXT,
    author_nick TEXT,
    author_roles TEXT,
    body TEXT,
    assignee TEXT,
    pinned INTEGER DEFAULT 0,
    faction TEXT,
    created_at INTEGER,
    updated_at INTEGER,
    FOREIGN KEY (author_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS replies (
    id TEXT PRIMARY KEY,
    topic_id TEXT,
    author_id TEXT,
    author_nick TEXT,
    author_roles TEXT,
    body TEXT,
    internal INTEGER DEFAULT 0,
    created_at INTEGER,
    FOREIGN KEY (topic_id) REFERENCES topics(id)
  );

  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id TEXT,
    by_user TEXT,
    action TEXT,
    status TEXT,
    at INTEGER
  );

  CREATE TABLE IF NOT EXISTS news (
    id TEXT PRIMARY KEY,
    title TEXT,
    body TEXT,
    author TEXT,
    date INTEGER
  );

  CREATE TABLE IF NOT EXISTS notifs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    text TEXT,
    topic_id TEXT,
    read INTEGER DEFAULT 0,
    at INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_topics_category ON topics(category);
  CREATE INDEX IF NOT EXISTS idx_topics_status ON topics(status);
  CREATE INDEX IF NOT EXISTS idx_topics_server ON topics(server);
  CREATE INDEX IF NOT EXISTS idx_replies_topic ON replies(topic_id);
  CREATE INDEX IF NOT EXISTS idx_notifs_user ON notifs(user_id);
`);

// ========== INIT DATA VALIDATION ==========
function validateInitData(initData, botToken) {
  if (!initData || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');

    const entries = [...params.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calculated = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (calculated !== hash) return null;

    const authDate = parseInt(params.get('auth_date') || '0', 10);
    if (Date.now() / 1000 - authDate > 86400) return null; // 24h

    const userStr = params.get('user');
    if (!userStr) return null;
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

// ========== EXPRESS ==========
const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));

// Static frontend
const frontendPath = path.join(__dirname, 'frontend');
app.use(express.static(frontendPath));

// Auth middleware
function auth(req, res, next) {
  const initData = req.headers['x-telegram-init-data'] || req.body?.initData || '';
  const user = validateInitData(initData, BOT_TOKEN);
  if (!user && process.env.NODE_ENV === 'production') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.tgUser = user || { id: 0, first_name: 'Demo', username: 'demo' };
  next();
}

// --- API ---

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: Date.now() });
});

app.post('/api/auth', auth, (req, res) => {
  const tg = req.tgUser;
  const id = String(tg.id);
  let user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);

  if (!user) {
    const now = Date.now();
    const nick = tg.username || tg.first_name || 'Player_' + tg.id;
    db.prepare(`
      INSERT INTO users (id, tg_id, username, first_name, last_name, nick, roles, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, tg.id, tg.username || null, tg.first_name || null, tg.last_name || null, nick, '["player"]', now, now);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  } else {
    db.prepare(`
      UPDATE users SET username = ?, first_name = ?, last_name = ?, updated_at = ? WHERE id = ?
    `).run(tg.username || null, tg.first_name || null, tg.last_name || null, Date.now(), id);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }

  res.json({
    id: user.id,
    tgId: user.tg_id,
    username: user.username,
    firstName: user.first_name,
    nick: user.nick,
    server: user.server,
    roles: JSON.parse(user.roles || '["player"]'),
    faction: user.faction,
  });
});

app.patch('/api/profile', auth, (req, res) => {
  const id = String(req.tgUser.id);
  const { nick, server, faction } = req.body;
  if (!nick || nick.length < 2) return res.status(400).json({ error: 'Ник обязателен' });

  db.prepare(`
    UPDATE users SET nick = ?, server = ?, faction = ?, updated_at = ? WHERE id = ?
  `).run(nick, server || null, faction || null, Date.now(), id);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.json({
    id: user.id,
    nick: user.nick,
    server: user.server,
    roles: JSON.parse(user.roles || '["player"]'),
    faction: user.faction,
  });
});

app.get('/api/topics', auth, (req, res) => {
  const { category, status, server, type, limit = 50, offset = 0 } = req.query;
  let sql = 'SELECT * FROM topics WHERE 1=1';
  const params = [];

  if (category) { sql += ' AND category = ?'; params.push(category); }
  if (status && status !== 'all') { sql += ' AND status = ?'; params.push(status); }
  if (server && server !== 'all') { sql += ' AND server = ?'; params.push(server); }
  if (type) { sql += ' AND type = ?'; params.push(type); }

  sql += ' ORDER BY pinned DESC, updated_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const rows = db.prepare(sql).all(...params);
  const topics = rows.map(rowToTopic);
  res.json(topics);
});

app.get('/api/topics/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });

  const topic = rowToTopic(row);
  topic.replies = db.prepare('SELECT * FROM replies WHERE topic_id = ? ORDER BY created_at ASC')
    .all(req.params.id)
    .map(r => ({
      id: r.id,
      authorId: r.author_id,
      authorNick: r.author_nick,
      authorRoles: JSON.parse(r.author_roles || '[]'),
      body: r.body,
      internal: !!r.internal,
      createdAt: r.created_at,
    }));
  topic.history = db.prepare('SELECT * FROM history WHERE topic_id = ? ORDER BY at ASC')
    .all(req.params.id)
    .map(h => ({ at: h.at, by: h.by_user, action: h.action, status: h.status }));

  res.json(topic);
});

app.post('/api/topics', auth, (req, res) => {
  const tg = req.tgUser;
  const id = String(tg.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return res.status(401).json({ error: 'User not found' });

  const { type, category, title, body, server, faction } = req.body;
  if (!title || !body || !category) return res.status(400).json({ error: 'title, body, category required' });

  const topicId = 't' + Date.now() + Math.random().toString(36).slice(2, 6);
  const now = Date.now();
  const roles = user.roles || '["player"]';

  db.prepare(`
    INSERT INTO topics (id, type, category, title, status, server, author_id, author_nick, author_roles, body, faction, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(topicId, type || 'topic', category, title, server || null, id, user.nick, roles, body, faction || null, now, now);

  db.prepare('INSERT INTO history (topic_id, by_user, action, status, at) VALUES (?, ?, ?, ?, ?)')
    .run(topicId, 'system', 'created', 'open', now);

  // Notifs to mods — simplified: store global for now
  const notifId = 'nf' + Date.now();
  db.prepare('INSERT INTO notifs (id, user_id, text, topic_id, read, at) VALUES (?, ?, ?, ?, 0, ?)')
    .run(notifId, 'admins', `Новая тема: ${title.slice(0, 50)}`, topicId, now);

  res.status(201).json({ id: topicId });
});

app.post('/api/topics/:id/reply', auth, (req, res) => {
  const tg = req.tgUser;
  const userId = String(tg.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(401).json({ error: 'User not found' });

  const { body, internal } = req.body;
  if (!body) return res.status(400).json({ error: 'body required' });

  const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id);
  if (!topic) return res.status(404).json({ error: 'Topic not found' });
  if (topic.status === 'closed') return res.status(400).json({ error: 'Topic closed' });

  const replyId = 'r' + Date.now();
  const now = Date.now();
  db.prepare(`
    INSERT INTO replies (id, topic_id, author_id, author_nick, author_roles, body, internal, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(replyId, req.params.id, userId, user.nick, user.roles, body, internal ? 1 : 0, now);

  db.prepare('UPDATE topics SET updated_at = ? WHERE id = ?').run(now, req.params.id);

  res.status(201).json({ id: replyId });
});

app.patch('/api/topics/:id/status', auth, (req, res) => {
  const tg = req.tgUser;
  const userId = String(tg.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(401).json({ error: 'User not found' });

  const roles = JSON.parse(user.roles || '[]');
  const canChange = ['mod', 'admin', 'ga', 'zga', 'tech', 'dev'].some(r => roles.includes(r));
  if (!canChange) return res.status(403).json({ error: 'No permission' });

  const { status, assignee } = req.body;
  const allowed = ['open', 'in_progress', 'need_proof', 'resolved', 'rejected', 'closed', 'overdue'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const now = Date.now();
  db.prepare('UPDATE topics SET status = ?, assignee = COALESCE(?, assignee), updated_at = ? WHERE id = ?')
    .run(status, assignee || null, now, req.params.id);

  db.prepare('INSERT INTO history (topic_id, by_user, action, status, at) VALUES (?, ?, ?, ?, ?)')
    .run(req.params.id, userId, 'status', status, now);

  res.json({ ok: true });
});

app.get('/api/news', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM news ORDER BY date DESC LIMIT 20').all();
  res.json(rows.map(r => ({
    id: r.id,
    title: r.title,
    body: r.body,
    author: r.author,
    date: r.date,
  })));
});

app.get('/api/admin/stats', auth, (req, res) => {
  const open = db.prepare("SELECT COUNT(*) as c FROM topics WHERE status = 'open'").get().c;
  const progress = db.prepare("SELECT COUNT(*) as c FROM topics WHERE status = 'in_progress'").get().c;
  const overdue = db.prepare("SELECT COUNT(*) as c FROM topics WHERE status = 'overdue'").get().c;
  res.json({ open, progress, overdue });
});

function rowToTopic(row) {
  return {
    id: row.id,
    type: row.type,
    category: row.category,
    title: row.title,
    status: row.status,
    server: row.server,
    authorId: row.author_id,
    authorNick: row.author_nick,
    authorRoles: JSON.parse(row.author_roles || '[]'),
    body: row.body,
    assignee: row.assignee,
    pinned: !!row.pinned,
    faction: row.faction,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    replies: [],
    history: [],
  };
}

// Fallback SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// ========== BOT ==========
let bot = null;
if (BOT_TOKEN) {
  bot = new Bot(BOT_TOKEN);

  function forumKeyboard() {
    const kb = new InlineKeyboard();
    if (WEBAPP_URL) kb.webApp('🌸 Открыть форум', WEBAPP_URL);
    return kb;
  }

  bot.command('start', async (ctx) => {
    await ctx.reply(
      '🌸 *Sakura Mobile RP* — официальный форум проекта.\n\n' +
      'Жалобы • Заявления во фракции • Правила • Новости\n\n' +
      'Нажми кнопку ниже, чтобы открыть форум.',
      { parse_mode: 'Markdown', reply_markup: forumKeyboard() }
    );
  });

  bot.command('app', async (ctx) => {
    await ctx.reply('Открыть форум:', { reply_markup: forumKeyboard() });
  });

  bot.command('forum', async (ctx) => {
    await ctx.reply('🌸 Форум Sakura Mobile RP', { reply_markup: forumKeyboard() });
  });

  bot.catch((err) => console.error('Bot error:', err));

  bot.start({
    onStart: async (info) => {
      console.log(`Bot @${info.username} started`);
      // Синяя кнопка меню слева внизу в чате с ботом
      try {
        if (WEBAPP_URL) {
          await bot.api.setChatMenuButton({
            menu_button: {
              type: 'web_app',
              text: 'Форум',
              web_app: { url: WEBAPP_URL },
            },
          });
          console.log('[bot] Menu button set ->', WEBAPP_URL);
        }
      } catch (e) {
        console.warn('[bot] setChatMenuButton failed:', e.message);
      }
    },
  });
} else {
  console.warn('[bot] BOT_TOKEN empty — polling disabled');
}

// ========== OVERDUE CRON (simple) ==========
setInterval(() => {
  const threshold = Date.now() - 86400000;
  const r = db.prepare(`
    UPDATE topics SET status = 'overdue', updated_at = ?
    WHERE status = 'open' AND created_at < ?
  `).run(Date.now(), threshold);
  if (r.changes > 0) {
    console.log(`[cron] Marked ${r.changes} topics as overdue`);
  }
}, 60000 * 30); // every 30 min

// ========== START ==========
app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Sakura Forum API on 0.0.0.0:${PORT}`);
  console.log(`Frontend: ${frontendPath}`);
  console.log(`DB: ${dbPath}`);
});
