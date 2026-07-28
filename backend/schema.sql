-- ==========================================================================
-- D1 (Cloudflare) 資料庫結構 — 上雲時執行：
--   wrangler d1 execute weteam --file=backend/schema.sql
-- ==========================================================================

-- 客戶（每人一行，id = 連結 token）
CREATE TABLE IF NOT EXISTS clients (
  id          TEXT PRIMARY KEY,
  name        TEXT,
  note        TEXT,
  created_at  INTEGER
);

-- 內容登記（對應 content-index.js 嘅 article id）
CREATE TABLE IF NOT EXISTS articles (
  id        TEXT PRIMARY KEY,
  title     TEXT,
  category  TEXT,
  url       TEXT
);

-- 每次打開一個 session（存最新累積快照，upsert）
CREATE TABLE IF NOT EXISTS sessions (
  session_id     TEXT PRIMARY KEY,
  visitor_id     TEXT,
  client_token   TEXT,
  article_id     TEXT,
  entered_name   TEXT,
  total_dwell_ms INTEGER DEFAULT 0,
  max_scroll_pct INTEGER DEFAULT 0,
  reached_cta    INTEGER DEFAULT 0,
  country        TEXT,
  ua             TEXT,
  started_at     INTEGER,
  updated_at     INTEGER
);
CREATE INDEX IF NOT EXISTS idx_sessions_client  ON sessions(client_token);
CREATE INDEX IF NOT EXISTS idx_sessions_article ON sessions(article_id);

-- 每個 session 嘅分節累積停留
CREATE TABLE IF NOT EXISTS section_times (
  session_id  TEXT,
  section_id  TEXT,
  ms          INTEGER DEFAULT 0,
  PRIMARY KEY (session_id, section_id)
);

-- 可選：原始心跳記錄（除錯／時序分析用，可定期清理）
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id  TEXT,
  type        TEXT,
  ts          INTEGER,
  payload     TEXT
);
