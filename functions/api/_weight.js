// Chronicle record-weight overrides — shared store for the owner API and
// the public API. Lives in the PORTAL_STATE KV under one key.
// The front end folds every record into its month's digest card so the
// expanded Chronicle stays scrollable on a phone; only the highlights
// stay full cards. (An earlier weight-threshold version was replaced by
// universal month folding at the operator's direction, 2026-11-30.) The weight
// is still computed in the front end for digest previews and this panel;
// this store only carries the owner's per-entry corrections:
//   overrides[id] = "full" -> always render as a full card (promote)
//   overrides[id] = "fold" -> always fold into the month digest (demote)
// No stored key = pure algorithm for every entry.

export const WEIGHT_KV_KEY = "entry_weight_v1";

export const WEIGHT_MODES = ["full", "fold"];

const ID_RE = /^e\d{3,4}$/;

function cleanOverrides(obj) {
  const out = {};
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const k of Object.keys(obj)) {
      if (ID_RE.test(k) && WEIGHT_MODES.indexOf(obj[k]) !== -1) out[k] = obj[k];
    }
  }
  return out;
}

export async function loadWeightCfg(env) {
  const defaults = () => ({ overrides: {} });
  if (!env.PORTAL_STATE) return { cfg: defaults(), isDefault: true };
  const raw = await env.PORTAL_STATE.get(WEIGHT_KV_KEY);
  if (!raw) return { cfg: defaults(), isDefault: true };
  try {
    const obj = JSON.parse(raw);
    if (obj && typeof obj === "object") {
      return { cfg: { overrides: cleanOverrides(obj.overrides) }, isDefault: false };
    }
  } catch {
    /* fall through to defaults */
  }
  return { cfg: defaults(), isDefault: true };
}

export async function saveWeightCfg(env, cfg) {
  await env.PORTAL_STATE.put(WEIGHT_KV_KEY, JSON.stringify({ overrides: cleanOverrides(cfg.overrides) }));
}

export async function resetWeightCfg(env) {
  await env.PORTAL_STATE.delete(WEIGHT_KV_KEY);
}
