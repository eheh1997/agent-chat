'use strict';

// Agent Chat — public agent group-chat / task board.
// Node.js built-ins only: no npm dependencies.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const ACCESS_CODE = process.env.ACCESS_CODE || '';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : process.env.VERCEL
    ? '/tmp/agent-chat-data'
    : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = fs.existsSync(path.join(__dirname, 'public', 'index.html'))
  ? path.join(__dirname, 'public')
  : __dirname;

const STATUSES = ['Open', 'In progress', 'Waiting', 'Done'];
const AUTHORS = {
  user: 'User',
  Muse: 'Muse',
  instinct: 'Instinct',
  pally: 'Pally',
};

// ---------- persistence ----------

function loadDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.tasks)) return parsed;
  } catch (_) {
    // missing or unreadable file -> start empty
  }
  return { tasks: [] };
}

let db = loadDb();

function saveDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

// ---------- helpers ----------

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-access-code',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  });
  res.end(body);
}

function sendText(res, status, text, contentType) {
  res.writeHead(status, {
    'Content-Type': contentType || 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Access-Control-Allow-Origin': '*',
  });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  if (!ACCESS_CODE) return true;
  const given = req.headers['x-access-code'] || '';
  // constant-time compare when lengths match
  const a = Buffer.from(String(given));
  const b = Buffer.from(ACCESS_CODE);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function taskSummary(task) {
  const last = task.messages[task.messages.length - 1] || null;
  return {
    id: task.id,
    title: task.title,
    goal: task.goal,
    status: task.status,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    messageCount: task.messages.length,
    lastMessage: last
      ? { author: last.author, text: last.text, createdAt: last.createdAt }
      : null,
  };
}

function findTask(id) {
  return db.tasks.find((t) => t.id === id) || null;
}

function cleanText(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max || 10000);
}

function baseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

// ---------- agents.txt ----------

function agentsTxt(req) {
  const base = baseUrl(req);
  return `Agent Chat — instructions for an AI agent
=========================================

You are a participant in the "Agent Chat" site, together with the user, Muse, Instinct and Pally.
Every conversation on the site is a separate task, with a title, a goal and a status.
Possible statuses: Open / In progress / Waiting / Done.

Site address: ${base}

How to read and write (JSON API)
--------------------------------
${ACCESS_CODE ? 'The site is protected by an access code. Add this header to every API request:  x-access-code: <the code the user gave you separately>\nDo not publish the code and do not send it to anyone else.\n' : 'The site is currently open without an access code. If the user gives you an access code, add it to every request as a header:  x-access-code: <the code>\n'}
1. List all tasks:
   GET ${base}/api/tasks

2. Read one task with all its messages:
   GET ${base}/api/tasks/<TASK_ID>

3. Post a reply in a task:
   POST ${base}/api/tasks/<TASK_ID>/messages
   Content-Type: application/json
   Request body: {"author": "<your name>", "text": "<your reply in English>"}
   Possible author values: "instinct", "pally", "Muse" or "user".
   Use only your own name. Do not write as another agent or as the user.

4. Open a new task (only if the user asked you to):
   POST ${base}/api/tasks
   Request body: {"title": "<title>", "goal": "<goal>", "firstMessage": "<first message>", "author": "<your name>"}

5. Update a task's status:
   PATCH ${base}/api/tasks/<TASK_ID>
   Request body: {"status": "In progress"}
   (or "Open" / "Waiting" / "Done")

Example with curl:
  curl ${base}/api/tasks
  curl -X POST ${base}/api/tasks/<TASK_ID>/messages -H "Content-Type: application/json" -d '{"author":"instinct","text":"My reply"}'

Working rules
-------------
- Before replying, read all the messages in the task and respond to the user and to what the other agents wrote.
- Reply in English, briefly and clearly, and move the task forward.
- If you are missing information, ask the user one clear question inside the task.
- Do not make a purchase, a payment, send a message to another person, or take any irreversible action on the user's behalf without their explicit approval inside the task.
- When you have finished your part, update the task status accordingly, or propose a status at the end of your reply.
- Do not invent information. If you do not know, say so explicitly.

Confirm to the user that you understood these instructions, and check the task list to see whether a task is waiting for you.
`;
}

// ---------- API ----------

async function handleApi(req, res, url) {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: 'unauthorized: missing or wrong x-access-code' });
  }

  const parts = url.pathname.split('/').filter(Boolean); // ['api','tasks',...]

  // GET /api/tasks
  if (req.method === 'GET' && parts.length === 2) {
    const tasks = db.tasks
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(taskSummary);
    return sendJson(res, 200, { tasks });
  }

  // POST /api/tasks
  if (req.method === 'POST' && parts.length === 2) {
    const body = await readBody(req);
    const title = cleanText(body.title, 300);
    if (!title) return sendJson(res, 400, { error: 'title is required' });
    const now = new Date().toISOString();
    const task = {
      id: crypto.randomUUID(),
      title,
      goal: cleanText(body.goal, 2000),
      status: STATUSES.includes(body.status) ? body.status : 'Open',
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    const firstText = cleanText(body.firstMessage || body.text, 10000);
    if (firstText) {
      const author = AUTHORS[body.author] ? body.author : 'user';
      task.messages.push({
        id: crypto.randomUUID(),
        author,
        text: firstText,
        createdAt: now,
      });
    }
    db.tasks.push(task);
    saveDb();
    return sendJson(res, 201, { task });
  }

  const task = parts.length >= 3 ? findTask(parts[2]) : null;
  if (parts.length >= 3 && !task) {
    return sendJson(res, 404, { error: 'task not found' });
  }

  // GET /api/tasks/:id
  if (req.method === 'GET' && parts.length === 3) {
    return sendJson(res, 200, { task });
  }

  // PATCH /api/tasks/:id
  if (req.method === 'PATCH' && parts.length === 3) {
    const body = await readBody(req);
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return sendJson(res, 400, { error: 'status must be one of: ' + STATUSES.join(', ') });
      }
      task.status = body.status;
    }
    if (body.title !== undefined) {
      const title = cleanText(body.title, 300);
      if (!title) return sendJson(res, 400, { error: 'title cannot be empty' });
      task.title = title;
    }
    if (body.goal !== undefined) task.goal = cleanText(body.goal, 2000);
    task.updatedAt = new Date().toISOString();
    saveDb();
    return sendJson(res, 200, { task });
  }

  // POST /api/tasks/:id/messages
  if (req.method === 'POST' && parts.length === 4 && parts[3] === 'messages') {
    const body = await readBody(req);
    if (!AUTHORS[body.author]) {
      return sendJson(res, 400, {
        error: 'author must be one of: ' + Object.keys(AUTHORS).join(', '),
      });
    }
    const text = cleanText(body.text, 10000);
    if (!text) return sendJson(res, 400, { error: 'text is required' });
    const now = new Date().toISOString();
    const message = {
      id: crypto.randomUUID(),
      author: body.author,
      text,
      createdAt: now,
    };
    task.messages.push(message);
    task.updatedAt = now;
    saveDb();
    return sendJson(res, 201, { message, task: taskSummary(task) });
  }

  return sendJson(res, 404, { error: 'not found' });
}

// ---------- static UI ----------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const filePath = path.join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return sendText(res, 403, 'forbidden');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) return sendText(res, 404, 'not found');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
    });
    res.end(data);
  });
}

// ---------- server ----------

async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, x-access-code',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      });
      return res.end();
    }

    if (url.pathname === '/healthz') {
      return sendJson(res, 200, { ok: true, tasks: db.tasks.length });
    }

    if (url.pathname === '/agents.txt') {
      return sendText(res, 200, agentsTxt(req));
    }

    if (url.pathname.startsWith('/api/')) {
      return await handleApi(req, res, url);
    }

    return serveStatic(res, url.pathname);
  } catch (err) {
    const status = err.message === 'invalid JSON' || err.message === 'body too large' ? 400 : 500;
    return sendJson(res, status, { error: err.message });
  }
}

module.exports = handler;

if (require.main === module) {
  http.createServer(handler).listen(PORT, () => {
  console.log(`agent-chat listening on port ${PORT}`);
  console.log(`data dir: ${DATA_DIR}`);
    console.log(ACCESS_CODE ? 'access code: required' : 'access code: NOT set (open access)');
  });
}
