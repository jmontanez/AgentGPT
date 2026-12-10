// Storage: Supabase (via its REST API, no extra packages).
// If SUPABASE_URL is not set, falls back to in-memory storage (local testing only).

const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const mem = { handled: new Set(), state: new Map(), events: [] };
const useMem = () => !SB_URL || !SB_KEY;
export const _mem = mem; // for tests

async function sb(path, opts = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  if (!r.ok) throw new Error(`supabase ${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// Atomically mark something (a comment or DM) as handled.
// Returns true the first time, false if it was already handled.
export async function claim(id) {
  if (useMem()) {
    if (mem.handled.has(id)) return false;
    mem.handled.add(id);
    return true;
  }
  const rows = await sb("ig_handled?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ id }),
  });
  return Array.isArray(rows) && rows.length === 1;
}

export async function getState(key) {
  if (useMem()) return mem.state.get(key) ?? null;
  const rows = await sb(`ig_state?key=eq.${encodeURIComponent(key)}&select=value`);
  return rows?.[0]?.value ?? null;
}

export async function setState(key, value) {
  if (useMem()) return void mem.state.set(key, String(value));
  await sb("ig_state?on_conflict=key", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ key, value: String(value), updated_at: new Date().toISOString() }),
  });
}

export async function logEvent(e) {
  const row = { created_at: new Date().toISOString(), ...e };
  console.log("[event]", JSON.stringify(row));
  if (useMem()) return void mem.events.unshift(row);
  await sb("ig_events", { method: "POST", body: JSON.stringify(row) }).catch((err) =>
    console.error("logEvent failed", err.message)
  );
}

export async function recentEvents(n = 100) {
  if (useMem()) return mem.events.slice(0, n);
  return sb(`ig_events?select=*&order=created_at.desc&limit=${n}`);
}

// How many DMs were actually sent since `sinceIso` (optionally for one user + rule).
export async function sentCount(sinceIso, { userId, rule } = {}) {
  if (useMem()) {
    return mem.events.filter(
      (e) =>
        e.result === "sent" &&
        e.created_at >= sinceIso &&
        (!userId || e.user_id === userId) &&
        (!rule || e.rule === rule)
    ).length;
  }
  let q = `ig_events?select=id&result=eq.sent&created_at=gte.${encodeURIComponent(sinceIso)}&limit=1000`;
  if (userId) q += `&user_id=eq.${encodeURIComponent(userId)}`;
  if (rule) q += `&rule=eq.${encodeURIComponent(rule)}`;
  return (await sb(q)).length;
}
