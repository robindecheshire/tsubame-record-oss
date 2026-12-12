// Title-emoji settings for Chronicle entries — shared store for the owner
// API and the public API. Lives in the PORTAL_STATE KV under one key;
// until an owner saves changes, DEFAULT_CATS below are served and there
// are no per-entry overrides.
// Effective emoji for an entry, resolved by the front end:
//   owner override ("" = explicitly none) > almanac echo emoji > category default.
// Category defaults are scene-mapped from Tsubame's own posts (scene
// study 2026-11-30, ~/workspace/tsubame/analysis/emoji-scene-study-2026-11-30.md):
// each default is the marker she herself stamps on that kind of post —
// 🐦 her announcement bracket, ✨ her stream sparkle, ㊗️ her achievement
// bracket (DL / plays / rankings / subscriber counts), ▶️ her YouTube
// bracket, 🎧 her music-release header, 🎤 her live-appearance bracket.

export const EMOJI_KV_KEY = "entry_emoji_v1";

export const EMOJI_CATEGORIES = ["daily", "milestone", "media", "work", "event", "stream"];

export const DEFAULT_CATS = {
  daily: "🐦",
  milestone: "㊗️",
  media: "▶️",
  work: "🎧",
  event: "🎤",
  stream: "✨",
};

export async function loadEmojiCfg(env) {
  const defaults = () => ({ cats: { ...DEFAULT_CATS }, overrides: {} });
  if (!env.PORTAL_STATE) return { cfg: defaults(), isDefault: true };
  const raw = await env.PORTAL_STATE.get(EMOJI_KV_KEY);
  if (!raw) return { cfg: defaults(), isDefault: true };
  try {
    const obj = JSON.parse(raw);
    if (obj && typeof obj === "object") {
      const cats = { ...DEFAULT_CATS };
      if (obj.cats && typeof obj.cats === "object") {
        for (const k of EMOJI_CATEGORIES) {
          if (typeof obj.cats[k] === "string") cats[k] = obj.cats[k];
        }
      }
      const overrides =
        obj.overrides && typeof obj.overrides === "object" && !Array.isArray(obj.overrides)
          ? obj.overrides
          : {};
      return { cfg: { cats, overrides }, isDefault: false };
    }
  } catch {
    /* fall through to defaults */
  }
  return { cfg: defaults(), isDefault: true };
}

export async function saveEmojiCfg(env, cfg) {
  await env.PORTAL_STATE.put(EMOJI_KV_KEY, JSON.stringify(cfg));
}

export async function resetEmojiCfg(env) {
  await env.PORTAL_STATE.delete(EMOJI_KV_KEY);
}
