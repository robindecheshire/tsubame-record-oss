// /api/owner/weight — owner-managed Chronicle record-weight overrides.
// Stored in the PORTAL_STATE KV (see ../_weight.js); served publicly
// through /api/weight. Actions: set (per-entry mode "full" | "fold"),
// clear (drop the override, back to the algorithm), reset (drop all).
// Audit entries carry only the action and entry id, never content.
import { getSession, sameOrigin, audit, json } from "./_shared.js";
import { loadWeightCfg, saveWeightCfg, resetWeightCfg, WEIGHT_MODES } from "../_weight.js";

const ID_RE = /^e\d{3,4}$/;

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.PORTAL_STATE) return json({ ok: false, error: "not_configured" }, 503);
  const session = await getSession(request, env);
  if (!session) return json({ ok: false, error: "unauthorized" }, 401);
  const { cfg, isDefault } = await loadWeightCfg(env);
  return json({ ok: true, overrides: cfg.overrides, is_default: isDefault });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.PORTAL_STATE) return json({ ok: false, error: "not_configured" }, 503);
  const session = await getSession(request, env);
  if (!session) return json({ ok: false, error: "unauthorized" }, 401);
  if (!sameOrigin(request)) return json({ ok: false, error: "bad_origin" }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  const action = body && body.action;
  const uid = session.uid;
  const { cfg } = await loadWeightCfg(env);

  if (action === "set") {
    if (!ID_RE.test(body.id || "")) return json({ ok: false, error: "invalid_id" }, 400);
    if (WEIGHT_MODES.indexOf(body.mode) === -1) return json({ ok: false, error: "invalid_mode" }, 400);
    cfg.overrides[body.id] = body.mode;
    await saveWeightCfg(env, cfg);
    await audit(env, context, uid, "weight_set", { id: body.id, mode: body.mode });
    return json({ ok: true, id: body.id, mode: body.mode });
  }
  if (action === "clear") {
    if (!ID_RE.test(body.id || "")) return json({ ok: false, error: "invalid_id" }, 400);
    delete cfg.overrides[body.id];
    await saveWeightCfg(env, cfg);
    await audit(env, context, uid, "weight_clear", { id: body.id });
    return json({ ok: true, id: body.id });
  }
  if (action === "reset") {
    await resetWeightCfg(env);
    await audit(env, context, uid, "weight_reset", {});
    return json({ ok: true, overrides: {} });
  }
  return json({ ok: false, error: "unknown_action" }, 400);
}
