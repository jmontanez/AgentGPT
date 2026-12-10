// Simple dashboard: /api/log?key=CRON_SECRET
import { recentEvents, getState } from "../lib/store.js";
import { isDryRun } from "../lib/handle.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function GET(request) {
  const key = new URL(request.url).searchParams.get("key");
  if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET) return new Response("unauthorized", { status: 401 });

  const [events, startedAt, lastPoll, lastHook, refreshed] = await Promise.all([
    recentEvents(100),
    getState("started_at"),
    getState("last_poll_at"),
    getState("last_webhook_at"),
    getState("token_refreshed_at"),
  ]);
  const color = { sent: "#16a34a", dry_run: "#2563eb", skipped: "#a16207", error: "#dc2626" };
  const rows = events
    .map(
      (e) => `<tr><td>${esc(new Date(e.created_at).toLocaleString())}</td><td>${esc(e.kind)}</td><td>@${esc(e.username || e.user_id)}</td>
<td>${esc(e.text)}</td><td>${esc(e.rule)}</td><td style="color:${color[e.result] || "inherit"};font-weight:600">${esc(e.result)}</td><td>${esc(e.error)}</td></tr>`
    )
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DM bot log</title><style>body{font:14px system-ui,sans-serif;margin:24px;color:#111}table{border-collapse:collapse;width:100%}
td,th{border-bottom:1px solid #e5e5e5;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f6f6f6}.s{display:flex;gap:24px;flex-wrap:wrap;margin-bottom:16px}
.s div{background:#f6f6f6;padding:8px 12px;border-radius:6px}</style></head><body>
<h1>DM bot</h1><div class="s">
<div>DRY_RUN: <b style="color:${isDryRun() ? "#2563eb" : "#16a34a"}">${isDryRun() ? "ON (nothing is sent)" : "OFF (live)"}</b></div>
<div>Started: ${esc(startedAt || "-")}</div><div>Last webhook: ${esc(lastHook || "-")}</div>
<div>Last poll: ${esc(lastPoll || "-")}</div><div>Token refreshed: ${esc(refreshed || "never")}</div></div>
<table><tr><th>Time</th><th>Type</th><th>User</th><th>What they said</th><th>Rule</th><th>Result</th><th>Error</th></tr>${rows || '<tr><td colspan="7">No events yet.</td></tr>'}</table>
</body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
