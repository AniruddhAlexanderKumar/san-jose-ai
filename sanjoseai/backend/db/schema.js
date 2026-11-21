const path = require('path');

let db;

// better-sqlite3 is listed as an optional dependency because it ships a native
// binary that must compile/download at install time. If it is unavailable
// (e.g. its install step failed on a restricted build host), fall back to the
// built-in node:sqlite module (Node.js 22.5+) so the API still works.
let BetterSqlite3 = null;
try {
  BetterSqlite3 = require('better-sqlite3');
} catch {
  // Native driver missing — use the node:sqlite fallback below.
}

function resolveDbPath() {
  if (process.env.DB_PATH) return process.env.DB_PATH;
  // Vercel (and other serverless hosts) only allow writes to /tmp,
  // and the filesystem is ephemeral — see README for persistence options.
  if (process.env.VERCEL) return '/tmp/data.db';
  return path.join(__dirname, '..', 'data.db');
}

function openDatabase(dbPath) {
  if (BetterSqlite3) {
    const handle = new BetterSqlite3(dbPath);
    handle.pragma('journal_mode = WAL');
    handle.pragma('foreign_keys = ON');
    return handle;
  }

  let DatabaseSync;
  try {
    ({ DatabaseSync } = require('node:sqlite'));
  } catch {
    throw new Error(
      'No SQLite driver available: better-sqlite3 could not be loaded and ' +
      "this Node.js version has no built-in node:sqlite module (requires 22.5+). " +
      'Upgrade Node.js or reinstall dependencies to build better-sqlite3.'
    );
  }
  const handle = new DatabaseSync(dbPath);
  handle.exec('PRAGMA journal_mode = WAL');
  handle.exec('PRAGMA foreign_keys = ON');
  // Minimal better-sqlite3-compatible surface used by this app:
  // db.pragma(str) and stmt.run(...) -> { changes, lastInsertRowid } numbers.
  handle.pragma = (str) => handle.exec('PRAGMA ' + str);
  const prepare = handle.prepare.bind(handle);
  handle.prepare = (sql) => {
    const stmt = prepare(sql);
    const run = stmt.run.bind(stmt);
    stmt.run = (...params) => {
      const result = run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowid: Number(result.lastInsertRowid),
      };
    };
    return stmt;
  };
  return handle;
}

function getDb() {
  if (!db) {
    db = openDatabase(resolveDbPath());
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS team (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      bio TEXT NOT NULL,
      image TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('upcoming','ongoing','past')),
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      image TEXT DEFAULT '',
      bullets TEXT DEFAULT '',
      ctaText TEXT DEFAULT '',
      ctaLink TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'AI World',
      date TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      image TEXT DEFAULT '',
      tags TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS research (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      authors TEXT NOT NULL,
      venue TEXT NOT NULL,
      description TEXT NOT NULL,
      link TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      description TEXT NOT NULL,
      image TEXT DEFAULT '',
      amazonLink TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS apps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT DEFAULT '',
      bullets TEXT DEFAULT '',
      stats TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      value TEXT NOT NULL,
      label TEXT NOT NULL,
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS positions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS values_t (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      displayOrder INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT DEFAULT '',
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL
    );
  `);
}

module.exports = { getDb };
