// ==========================================================================
// Cloudflare Pages Function：GET /dashboard-api?client=<token>&article=<id>
// 供儀表板查詢。建議另用 Cloudflare Access 保護整個 /dashboard 路徑。
// 部署位置：放到 repo 根目錄嘅 /functions/dashboard-api.js
// 需綁定 D1：env.DB
// ==========================================================================
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const client = url.searchParams.get("client");
  const article = url.searchParams.get("article");

  try {
    // 1) 無參數：客戶清單 + 每人總停留
    if (!client) {
      const r = await env.DB.prepare(
        `SELECT s.client_token AS token,
                COALESCE(c.name, s.entered_name, s.client_token) AS name,
                COUNT(*) AS opens,
                SUM(s.total_dwell_ms) AS total_dwell_ms,
                MAX(s.updated_at) AS last_seen
         FROM sessions s LEFT JOIN clients c ON c.id = s.client_token
         GROUP BY s.client_token
         ORDER BY last_seen DESC`
      ).all();
      return json({ ok: true, clients: r.results || [] });
    }

    // 2) 有 client 無 article：該客每篇文章摘要
    if (client && !article) {
      const r = await env.DB.prepare(
        `SELECT s.article_id,
                COALESCE(a.title, s.article_id) AS title,
                COUNT(*) AS opens,
                MAX(s.total_dwell_ms) AS best_dwell_ms,
                SUM(s.total_dwell_ms) AS total_dwell_ms,
                MAX(s.max_scroll_pct) AS max_scroll_pct,
                MAX(s.reached_cta) AS reached_cta,
                MAX(s.updated_at) AS last_seen
         FROM sessions s LEFT JOIN articles a ON a.id = s.article_id
         WHERE s.client_token = ?1
         GROUP BY s.article_id
         ORDER BY last_seen DESC`
      ).bind(client).all();
      return json({ ok: true, articles: r.results || [] });
    }

    // 3) client + article：分節停留熱度
    const r = await env.DB.prepare(
      `SELECT st.section_id, SUM(st.ms) AS ms
       FROM section_times st JOIN sessions s ON s.session_id = st.session_id
       WHERE s.client_token = ?1 AND s.article_id = ?2
       GROUP BY st.section_id
       ORDER BY ms DESC`
    ).bind(client, article).all();
    return json({ ok: true, sections: r.results || [] });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
