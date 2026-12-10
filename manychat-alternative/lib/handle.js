// The brain: match a comment/DM against rules.json and respond safely.
import rules from "../rules.json" with { type: "json" };
import { claim, logEvent, sentCount } from "./store.js";
import { privateReply, sendDM, publicReply, buildMessage, fallbackMessage } from "./ig.js";

const isDryRun = () => (process.env.DRY_RUN ?? "true").toLowerCase() !== "false";
const HOURLY_CAP = () => Number(process.env.MAX_DMS_PER_HOUR || 60);
const COOLDOWN_H = () => Number(process.env.COOLDOWN_HOURS || 24);
const JITTER_MS = () => Number(process.env.JITTER_MS ?? 2500);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = () => sleep(Math.floor(Math.random() * JITTER_MS()));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString();

const normalize = (s) =>
  (s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export function matchRule(text, { mediaId, source }) {
  const t = normalize(text);
  return rules.find((r) => {
    if (r.enabled === false) return false;
    if (source === "dm" && !r.also_in_dms) return false;
    if (source === "comment" && Array.isArray(r.posts) && !r.posts.includes(mediaId)) return false;
    return r.keywords.some((k) => {
      const kw = normalize(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return r.match === "contains" ? t.includes(normalize(k)) : new RegExp(`(^|[^a-z0-9])${kw}([^a-z0-9]|$)`).test(t);
    });
  });
}

async function guard(base) {
  if (base.user_id && (await sentCount(hoursAgo(COOLDOWN_H()), { userId: base.user_id, rule: base.rule })) > 0)
    return "cooldown (already sent to this person recently)";
  if ((await sentCount(hoursAgo(1))) >= HOURLY_CAP()) return "hourly cap reached";
  return null;
}

async function sendWithFallback(send, dm) {
  try {
    await send(buildMessage(dm));
  } catch (e) {
    if (!dm.button?.url) throw e;
    await send(fallbackMessage(dm)); // button card rejected -> plain text + link
  }
}

// c = { id, text, fromId, username, mediaId }
export async function handleComment(c) {
  const me = process.env.IG_USER_ID;
  if (!c.id || !c.text) return;
  if (me && c.fromId === me) return; // our own public replies trigger webhooks too: ignore them

  const rule = matchRule(c.text, { mediaId: c.mediaId, source: "comment" });
  if (!rule) return;
  if (!(await claim(`c:${c.id}`))) return; // already handled (webhook retry or poll overlap)

  const base = { kind: "comment", username: c.username, user_id: c.fromId, text: c.text, rule: rule.name };
  const blocked = await guard(base);
  if (blocked) return logEvent({ ...base, result: "skipped", error: blocked });
  if (isDryRun()) return logEvent({ ...base, result: "dry_run" });

  try {
    await jitter();
    await sendWithFallback((m) => privateReply(c.id, m), rule.dm);
  } catch (e) {
    return logEvent({ ...base, result: "error", error: `DM: ${e.message}` });
  }
  let pubErr = null;
  if (rule.public_replies?.length) {
    try {
      await jitter();
      await publicReply(c.id, pick(rule.public_replies).replace("{username}", c.username || "there"));
    } catch (e) {
      pubErr = `public reply: ${e.message}`;
    }
  }
  return logEvent({ ...base, result: "sent", error: pubErr });
}

// d = { mid, senderId, text }
export async function handleDM(d) {
  const me = process.env.IG_USER_ID;
  if (!d.mid || !d.text || (me && d.senderId === me)) return;
  const rule = matchRule(d.text, { source: "dm" });
  if (!rule) return;
  if (!(await claim(`m:${d.mid}`))) return;

  const base = { kind: "dm", username: null, user_id: d.senderId, text: d.text, rule: rule.name };
  const blocked = await guard(base);
  if (blocked) return logEvent({ ...base, result: "skipped", error: blocked });
  if (isDryRun()) return logEvent({ ...base, result: "dry_run" });

  try {
    await jitter();
    await sendWithFallback((m) => sendDM(d.senderId, m), rule.dm);
    return logEvent({ ...base, result: "sent" });
  } catch (e) {
    return logEvent({ ...base, result: "error", error: e.message });
  }
}

export { isDryRun };
