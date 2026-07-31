const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const ALLOWED_CATEGORIES = ['work', 'personal', 'study', 'errand'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];


function validateTaskInput(body, { partial = false } = {}) {
  const errors = [];
  const clean = {};

  if (!partial || body.text !== undefined) {
    if (typeof body.text !== 'string' || body.text.trim().length === 0) {
      errors.push('text is required and must be a non-empty string');
    } else if (body.text.trim().length > 140) {
      errors.push('text must be 140 characters or fewer');
    } else {
      clean.text = body.text.trim();
    }
  }

  if (body.category !== undefined) {
    if (!ALLOWED_CATEGORIES.includes(body.category)) {
      errors.push(`category must be one of: ${ALLOWED_CATEGORIES.join(', ')}`);
    } else {
      clean.category = body.category;
    }
  } else if (!partial) {
    clean.category = 'personal';
  }

  if (body.priority !== undefined) {
    if (!ALLOWED_PRIORITIES.includes(body.priority)) {
      errors.push(`priority must be one of: ${ALLOWED_PRIORITIES.join(', ')}`);
    } else {
      clean.priority = body.priority;
    }
  } else if (!partial) {
    clean.priority = 'medium';
  }

  if (body.dueDate !== undefined && body.dueDate !== '') {
    const parsed = new Date(body.dueDate);
    if (isNaN(parsed.getTime())) {
      errors.push('dueDate must be a valid date (YYYY-MM-DD)');
    } else {
      clean.dueDate = body.dueDate;
    }
  } else if (body.dueDate === '') {
    clean.dueDate = '';
  }

  if (body.done !== undefined) {
    if (typeof body.done !== 'boolean') {
      errors.push('done must be true or false');
    } else {
      clean.done = body.done;
    }
  } else if (!partial) {
    clean.done = false;
  }

  return { errors, clean };
}

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'id must be a positive integer' });
    return null;
  }
  return id;
}


app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.get('/api/tasks', (req, res) => {
  const { filter, category, priority, search } = req.query;

  if (category && !ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${ALLOWED_CATEGORIES.join(', ')}` });
  }
  if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of: ${ALLOWED_PRIORITIES.join(', ')}` });
  }

  try {
    const result = db.listTasks({ filter, category, priority, search });
    res.json({ count: result.length, tasks: result });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read tasks from the database' });
  }
});

app.get('/api/tasks/:id', (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;

  const task = db.getTaskById(id);
  if (!task) {
    return res.status(404).json({ error: `No task found with id "${req.params.id}"` });
  }
  res.json(task);
});

app.post('/api/tasks', (req, res) => {
  const { errors, clean } = validateTaskInput(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const task = db.createTask(clean);
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save the task to the database' });
  }
});

app.put('/api/tasks/:id', (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;

  const { errors, clean } = validateTaskInput(req.body || {}, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const updated = db.updateTask(id, clean);
    if (!updated) {
      return res.status(404).json({ error: `No task found with id "${req.params.id}"` });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update the task in the database' });
  }
});

app.delete('/api/tasks/:id', (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;

  try {
    const deleted = db.deleteTask(id);
    if (!deleted) {
      return res.status(404).json({ error: `No task found with id "${req.params.id}"` });
    }
    res.json({ message: 'Task deleted', task: deleted });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete the task from the database' });
  }
});

app.get('/api/stats', (req, res) => {
  try {
    res.json(db.getStats());
  } catch (err) {
    res.status(500).json({ error: 'Failed to read stats from the database' });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Daybook API running at http://localhost:${PORT}`);
  console.log('Database: daybook.db (SQLite, created automatically on first run)');
});