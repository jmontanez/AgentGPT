// Meta sends every new comment and DM here.
import crypto from "node:crypto";
import { handleComment, handleDM } from "../lib/handle.js";
import { setState } from "../lib/store.js";

// Step 1 of connecting the webhook: Meta checks we know the verify token.
export async function GET(request) {
  const u = new URL(request.url);
  if (u.searchParams.get("hub.mode") === "subscribe" && u.searchParams.get("hub.verify_token") === process.env.VERIFY_TOKEN) {
    return new Response(u.searchParams.get("hub.challenge") || "", { status: 200 });
  }
  return new Response("forbidden", { status: 403 });
}

export function verifySignature(raw, header, secret = process.env.IG_APP_SECRET) {
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(header.slice(7));
  return got.length === expected.length && crypto.timingSafeEqual(got, expected);
}

export async function POST(request) {
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("bad signature", { status: 401 });
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }

  const jobs = [];
  for (const entry of body.entry || []) {
    for (const ch of entry.changes || []) {
      if (ch.field !== "comments") continue;
      const v = ch.value || {};
      jobs.push(handleComment({ id: v.id, text: v.text, fromId: v.from?.id, username: v.from?.username, mediaId: v.media?.id }));
    }
    for (const m of entry.messaging || []) {
      if (!m.message || m.message.is_echo) continue;
      jobs.push(handleDM({ mid: m.message.mid, senderId: m.sender?.id, text: m.message.text }));
    }
  }
  const results = await Promise.allSettled(jobs);
  results.filter((r) => r.status === "rejected").forEach((r) => console.error(r.reason));
  await setState("last_webhook_at", new Date().toISOString()).catch(() => {});
  return new Response("ok", { status: 200 }); // always 200 so Meta doesn't disable the webhook
}
