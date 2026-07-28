// ==========================================================================
// Cloudflare Pages Function：POST /collect
// 接收 track.js 送嚟嘅累積快照，upsert 入 D1。
// 部署位置：把本檔放到 repo 根目錄嘅 /functions/collect.js（見 docs/cloudflare-setup.md）
// 需綁定 D1：env.DB
// ==========================================================================
export async function onRequestPost({ request, env }) {
  let s;
  try { s = await request.json(); }
  catch (e) { return json({ ok: false, error: "bad json" }, 400); }

  if (!s || !s.sessionId || !s.articleId) {
    return json({ ok: false, error: "missing fields" }, 400);
  }

  const now = Date.now();
  const country = (request.cf && request.cf.country) || null;
  const clientToken = String(s.clientToken || "anon").slice(0, 64);

  try {
    // sessions：最新快照覆蓋
    await env.DB.prepare(
      `INSERT INTO sessions
         (session_id, visitor_id, client_token, article_id, entered_name,
          total_dwell_ms, max_scroll_pct, reached_cta, country, ua, started_at, updated_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)
       ON CONFLICT(session_id) DO UPDATE SET
         total_dwell_ms = excluded.total_dwell_ms,
         max_scroll_pct = excluded.max_scroll_pct,
         reached_cta    = excluded.reached_cta,
         entered_name   = excluded.entered_name,
         updated_at     = excluded.updated_at`
    ).bind(
      s.sessionId, s.visitorId || null, clientToken, s.articleId, s.name || null,
      s.totalDwellMs | 0, s.maxScrollPct | 0, s.reachedCta ? 1 : 0,
      country, (s.ua || "").slice(0, 300), s.startedAt || now, now
    ).run();

    // section_times：逐節 upsert
    if (Array.isArray(s.sections)) {
      const stmts = s.sections.map((x) =>
        env.DB.prepare(
          `INSERT INTO section_times (session_id, section_id, ms)
           VALUES (?1,?2,?3)
           ON CONFLICT(session_id, section_id) DO UPDATE SET ms = excluded.ms`
        ).bind(s.sessionId, String(x.id).slice(0, 64), x.ms | 0)
      );
      if (stmts.length) await env.DB.batch(stmts);
    }

    // 確保 client / article 有登記（方便 dashboard join）
    await env.DB.prepare(
      `INSERT INTO clients (id, name, created_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(id) DO NOTHING`
    ).bind(clientToken, s.name || null, now).run();
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }

  return json({ ok: true });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
