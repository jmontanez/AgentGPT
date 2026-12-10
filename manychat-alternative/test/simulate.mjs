// Offline test: fakes Meta webhooks + the Instagram API. Run: npm test
import assert from "node:assert/strict";
import crypto from "node:crypto";

process.env.IG_APP_SECRET = "test-secret";
process.env.VERIFY_TOKEN = "vt";
process.env.IG_USER_ID = "ME";
process.env.IG_ACCESS_TOKEN = "tok";
process.env.JITTER_MS = "0";
process.env.CRON_SECRET = "cs";
delete process.env.SUPABASE_URL;

const calls = [];
let failButtons = false;
globalThis.fetch = async (url, opts = {}) => {
  const body = opts.body ? JSON.parse(opts.body) : null;
  calls.push({ url: String(url), method: opts.method || "GET", body });
  if (failButtons && body?.message?.attachment) return new Response(JSON.stringify({ error: { message: "template not allowed" } }), { status: 400 });
  return Response.json({ id: "ok" });
};

const { GET, POST } = await import("../api/webhook.js");
const { _mem } = await import("../lib/store.js");
const { matchRule } = await import("../lib/handle.js");

const sign = (raw, secret = "test-secret") => "sha256=" + crypto.createHmac("sha256", secret).update(raw).digest("hex");
const comment = (id, text, from = { id: "U1", username: "fan1" }) => ({
  object: "instagram",
  entry: [{ id: "ME", changes: [{ field: "comments", value: { id, text, from, media: { id: "M1" } } }] }],
});
async function hook(payload, sig) {
  const raw = JSON.stringify(payload);
  return POST(new Request("https://x/api/webhook", { method: "POST", body: raw, headers: { "x-hub-signature-256": sig ?? sign(raw) } }));
}
const dmCalls = () => calls.filter((c) => c.url.endsWith("/me/messages"));
const reset = () => { calls.length = 0; _mem.handled.clear(); _mem.events.length = 0; };

// Keyword matching
assert.ok(matchRule("MANYCHAT please!", { source: "comment" }));
assert.ok(matchRule("manychat🔥", { source: "comment" }));
assert.equal(matchRule("i hate manychatters", { source: "comment" }), undefined);
assert.equal(matchRule("nice video", { source: "comment" }), undefined);

// Webhook verification handshake
let r = await GET(new Request("https://x/api/webhook?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=123"));
assert.equal(await r.text(), "123");
r = await GET(new Request("https://x/api/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123"));
assert.equal(r.status, 403);

// Bad signature rejected
r = await hook(comment("C0", "manychat"), sign("x", "nope"));
assert.equal(r.status, 401);

// DRY_RUN (default) sends nothing but logs
reset();
await hook(comment("C1", "Manychat"));
assert.equal(dmCalls().length, 0);
assert.equal(_mem.events[0].result, "dry_run");

// Live: private reply with button + public reply
process.env.DRY_RUN = "false";
reset();
await hook(comment("C2", "manychat"));
assert.equal(dmCalls().length, 1);
assert.deepEqual(dmCalls()[0].body.recipient, { comment_id: "C2" });
assert.equal(dmCalls()[0].body.message.attachment.payload.template_type, "button");
assert.ok(calls.some((c) => c.url.endsWith("/C2/replies")));
assert.equal(_mem.events[0].result, "sent");

// Same comment again (Meta retry) -> ignored
await hook(comment("C2", "manychat"));
assert.equal(dmCalls().length, 1);

// Same person comments again within cooldown -> skipped
await hook(comment("C3", "manychat again"));
assert.equal(dmCalls().length, 1);
assert.match(_mem.events[0].error, /cooldown/);

// Our own reply containing the keyword -> ignored (no loop)
await hook(comment("C4", "manychat sent!", { id: "ME", username: "me" }));
assert.equal(dmCalls().length, 1);

// Button rejected -> falls back to plain text with link
reset();
failButtons = true;
await hook(comment("C5", "manychat", { id: "U2", username: "fan2" }));
failButtons = false;
assert.equal(dmCalls().length, 2);
assert.ok(dmCalls()[1].body.message.text.includes("https://"));
assert.equal(_mem.events[0].result, "sent");

// DM keyword
reset();
await hook({ object: "instagram", entry: [{ id: "ME", messaging: [{ sender: { id: "U3" }, recipient: { id: "ME" }, message: { mid: "MID1", text: "ManyChat" } }] }] });
assert.equal(dmCalls().length, 1);
assert.deepEqual(dmCalls()[0].body.recipient, { id: "U3" });

// Echo of our own DM -> ignored
await hook({ object: "instagram", entry: [{ id: "ME", messaging: [{ sender: { id: "ME" }, recipient: { id: "U3" }, message: { mid: "MID2", text: "manychat", is_echo: true } }] }] });
assert.equal(dmCalls().length, 1);

// Log page needs the key
const { GET: logGET } = await import("../api/log.js");
assert.equal((await logGET(new Request("https://x/api/log"))).status, 401);
assert.match(await (await logGET(new Request("https://x/api/log?key=cs"))).text(), /DRY_RUN/);

console.log("All tests passed ✅");
