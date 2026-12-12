// GET /api/weight — public, read-only Chronicle weight overrides
// (per-entry promote/demote set by the owner in /admin). Display data
// only; the weight algorithm itself runs in the front end.
import { loadWeightCfg } from "./_weight.js";

export async function onRequestGet(context) {
  const { env } = context;
  const { cfg } = await loadWeightCfg(env);
  return new Response(JSON.stringify({ ok: true, overrides: cfg.overrides }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
