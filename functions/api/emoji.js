// GET /api/emoji — public, read-only title-emoji settings for Chronicle
// entries: category defaults + per-entry owner overrides. Display data
// only; managed in /admin (see ./owner/emoji.js).
import { loadEmojiCfg } from "./_emoji.js";

export async function onRequestGet(context) {
  const { env } = context;
  const { cfg } = await loadEmojiCfg(env);
  return new Response(JSON.stringify({ ok: true, cats: cfg.cats, overrides: cfg.overrides }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
