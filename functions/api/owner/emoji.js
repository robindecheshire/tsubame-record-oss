// /api/owner/emoji — owner-managed title emoji for Chronicle entries.
// Stored in the PORTAL_STATE KV (see ../_emoji.js); served publicly
// through /api/emoji. Actions: set (per-entry override; "" suppresses
// the emoji for that entry), clear (drop the override, back to auto),
// set_cats (replace category defaults), reset (drop all settings).
// Audit entries carry only the action and entry id, never content.
import { getSession, sameOrigin, audit, json } from "./_shared.js";
import {
  loadEmojiCfg,
  saveEmojiCfg,
  resetEmojiCfg,
  EMOJI_CATEGORIES,
} from "../_emoji.js";

const ID_RE = /^e\d{3,4}$/;
const MAX_EMOJI = 16;

function cleanEmoji(v) {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (s.length > MAX_EMOJI) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(s)) return null;
  return s;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.PORTAL_STATE) return json({ ok: false, error: "not_configured" }, 503);
  const session = await getSession(request, env);
  if (!session) return json({ ok: false, error: "unauthorized" }, 401);
  const { cfg, isDefault } = await loadEmojiCfg(env);
  return json({ ok: true, cats: cfg.cats, overrides: cfg.overrides, is_default: isDefault });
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
  const { cfg } = await loadEmojiCfg(env);

  if (action === "set") {
    if (!ID_RE.test(body.id || "")) return json({ ok: false, error: "invalid_id" }, 400);
    const emoji = cleanEmoji(body.emoji);
    if (emoji === null) return json({ ok: false, error: "invalid_emoji" }, 400);
    cfg.overrides[body.id] = emoji;
    await saveEmojiCfg(env, cfg);
    await audit(env, context, uid, "emoji_set", { id: body.id });
    return json({ ok: true, id: body.id, emoji });
  }

  if (action === "clear") {
    if (!ID_RE.test(body.id || "")) return json({ ok: false, error: "invalid_id" }, 400);
    delete cfg.overrides[body.id];
    await saveEmojiCfg(env, cfg);
    await audit(env, context, uid, "emoji_clear", { id: body.id });
    return json({ ok: true, id: body.id });
  }

  if (action === "set_cats") {
    if (!body.cats || typeof body.cats !== "object") return json({ ok: false, error: "invalid_cats" }, 400);
    for (const k of EMOJI_CATEGORIES) {
      if (Object.prototype.hasOwnProperty.call(body.cats, k)) {
        const v = cleanEmoji(body.cats[k]);
        if (v === null) return json({ ok: false, error: "invalid_cats" }, 400);
        cfg.cats[k] = v;
      }
    }
    await saveEmojiCfg(env, cfg);
    await audit(env, context, uid, "emoji_cats", {});
    return json({ ok: true, cats: cfg.cats });
  }

  if (action === "reset") {
    await resetEmojiCfg(env);
    await audit(env, context, uid, "emoji_reset", {});
    const fresh = await loadEmojiCfg(env);
    return json({ ok: true, cats: fresh.cfg.cats, overrides: fresh.cfg.overrides, is_default: true });
  }

  return json({ ok: false, error: "unknown_action" }, 400);
}
