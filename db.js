const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = path.join(__dirname, 'daybook.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    text        TEXT NOT NULL,
    category    TEXT NOT NULL CHECK (category IN ('work','personal','study','errand')),
    priority    TEXT NOT NULL CHECK (priority IN ('low','medium','high')),
    due_date    TEXT,
    done        INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0,1)),
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const existingCount = db.prepare('SELECT COUNT(*) AS count FROM tasks').get().count;
if (existingCount === 0) {
  db.prepare(
    'INSERT INTO tasks (text, category, priority, due_date, done) VALUES (?, ?, ?, ?, ?)'
  ).run('Set up the database', 'work', 'high', '', 0);
}


function rowToTask(row) {
  return {
    id: row.id,
    text: row.text,
    category: row.category,
    priority: row.priority,
    dueDate: row.due_date || '',
    done: !!row.done,
    createdAt: row.created_at
  };
}


function listTasks({ filter, category, priority, search } = {}) {
  let sql = 'SELECT * FROM tasks WHERE 1=1';
  const params = [];

  if (filter === 'active') sql += ' AND done = 0';
  if (filter === 'done') sql += ' AND done = 1';
  if (category) { sql += ' AND category = ?'; params.push(category); }
  if (priority) { sql += ' AND priority = ?'; params.push(priority); }
  if (search) { sql += ' AND text LIKE ?'; params.push('%' + search + '%'); }

  sql += ' ORDER BY id DESC';

  const rows = db.prepare(sql).all(...params);
  return rows.map(rowToTask);
}

function getTaskById(id) {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  return row ? rowToTask(row) : null;
}

function createTask({ text, category, priority, dueDate, done }) {
  const info = db.prepare(
    'INSERT INTO tasks (text, category, priority, due_date, done) VALUES (?, ?, ?, ?, ?)'
  ).run(text, category, priority, dueDate || null, done ? 1 : 0);
  return getTaskById(Number(info.lastInsertRowid));
}

function updateTask(id, fields) {
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) return null;

  const merged = {
    text: fields.text !== undefined ? fields.text : existing.text,
    category: fields.category !== undefined ? fields.category : existing.category,
    priority: fields.priority !== undefined ? fields.priority : existing.priority,
    due_date: fields.dueDate !== undefined ? (fields.dueDate || null) : existing.due_date,
    done: fields.done !== undefined ? (fields.done ? 1 : 0) : existing.done
  };

  db.prepare(
    'UPDATE tasks SET text = ?, category = ?, priority = ?, due_date = ?, done = ? WHERE id = ?'
  ).run(merged.text, merged.category, merged.priority, merged.due_date, merged.done, id);

  return getTaskById(id);
}

function deleteTask(id) {
  const existing = getTaskById(id);
  if (!existing) return null;
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  return existing;
}

function getStats() {
  const open = db.prepare('SELECT COUNT(*) AS c FROM tasks WHERE done = 0').get().c;
  const done = db.prepare('SELECT COUNT(*) AS c FROM tasks WHERE done = 1').get().c;
  const total = db.prepare('SELECT COUNT(*) AS c FROM tasks').get().c;
  return { open, done, total };
}

module.exports = { listTasks, getTaskById, createTask, updateTask, deleteTask, getStats };