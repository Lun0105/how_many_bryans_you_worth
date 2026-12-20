// 排行榜 API（Cloudflare Pages Functions + D1）
// GET  /api/scores  → { base, rows: [{ name, score }] }（每個名字取最高分，前 30 名）
// POST /api/scores  → 寫入一筆成績 { name, score, correct, total, sec }

const TOTAL_Q = 25;
const MAX_SCORE = 494;   // (8×10 + 4×10 + 9×20 + 4×20) × 1.3
const MAX_PER_Q = 26;    // 進階題 20 分 × 1.3 速度加成
const MAX_SEC = 400;     // 所有題目時間上限加總 = 371 秒

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

export async function onRequestGet({ env }) {
  // SQLite：搭配 MAX() 時，name 會取自分數最高的那一列
  const { results } = await env.DB.prepare(
    `SELECT name, MAX(score) AS score
       FROM runs
      GROUP BY lower(name)
      ORDER BY score DESC
      LIMIT 30`
  ).all();
  const base = Number(env.BRYAN_BASE);
  return json({ base: base > 0 ? base : null, rows: results });
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_json' }, 400);
  }
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const { score, correct, total, sec } = body;

  if (name.length < 1 || [...name].length > 16) return json({ error: 'bad_name' }, 400);
  if (total !== TOTAL_Q) return json({ error: 'bad_total' }, 400);
  if (!isInt(correct, 0, TOTAL_Q)) return json({ error: 'bad_correct' }, 400);
  if (!isInt(score, 0, MAX_SCORE) || score > correct * MAX_PER_Q) return json({ error: 'bad_score' }, 400);
  if (!isInt(sec, 0, MAX_SEC)) return json({ error: 'bad_sec' }, 400);

  await env.DB.prepare('INSERT INTO runs (name, score, correct, total, sec) VALUES (?, ?, ?, ?, ?)')
    .bind(name, score, correct, total, sec)
    .run();
  return json({ ok: true }, 201);
}
