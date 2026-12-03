// social: posts videos from the `social-media` storage bucket to YouTube and Instagram.
// Driven by the social.* SQL functions; every non-OAuth route requires the x-social-key header,
// which must match the `social_admin_key` Vault secret. OAuth routes are protected by an HMAC'd state.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import { createClient } from "npm:@supabase/supabase-js@2";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 });
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const BUCKET = "social-media";
const BASE = `${Deno.env.get("SUPABASE_URL")}/functions/v1/social`;
const IG = "https://graph.instagram.com/v24.0";
const YT_SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
const IG_SCOPES = "instagram_business_basic,instagram_business_content_publish";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const page = (title: string, msg: string, status = 200) =>
  new Response(`<!doctype html><meta name=viewport content="width=device-width"><body style="font-family:system-ui;padding:40px;text-align:center"><h1>${title}</h1><p>${msg}</p>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

async function secret(name: string): Promise<string | null> {
  const r = await sql`select decrypted_secret from vault.decrypted_secrets where name = ${name} limit 1`;
  return r[0]?.decrypted_secret ?? null;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function hmacHex(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// state = account.platform.epoch.sig, valid for 1 hour
async function checkState(state: string | null, platform: string) {
  const parts = (state ?? "").split(".");
  if (parts.length !== 4) throw new Error("bad state");
  const [account, plat, ts, sig] = parts;
  const expected = await hmacHex((await secret("social_admin_key"))!, `${account}.${plat}.${ts}`);
  if (plat !== platform || !safeEqual(sig, expected)) throw new Error("bad state");
  if (Date.now() / 1000 - Number(ts) > 3600) throw new Error("This link expired. Ask for a new one.");
  return account;
}

async function form(url: string, body: Record<string, string>) {
  const r = await fetch(url, { method: "POST", body: new URLSearchParams(body) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(`${url} → ${r.status} ${JSON.stringify(j.error ?? j)}`);
  return j;
}

async function getJson(url: string, token?: string) {
  const r = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(`${url.split("?")[0]} → ${r.status} ${JSON.stringify(j.error ?? j)}`);
  return j;
}

async function saveAccount(a: Record<string, unknown>) {
  await sql`
    insert into social.accounts ${sql(a)}
    on conflict (account, platform) do update set
      external_id = excluded.external_id, name = excluded.name, access_token = excluded.access_token,
      refresh_token = coalesce(excluded.refresh_token, social.accounts.refresh_token),
      token_expires_at = excluded.token_expires_at, updated_at = now()`;
}

const inSeconds = (s: number) => new Date(Date.now() + s * 1000);

// ---------- OAuth: YouTube ----------
async function ytConnect(state: string) {
  await checkState(state, "youtube");
  const q = new URLSearchParams({
    client_id: (await secret("youtube_client_id"))!, redirect_uri: `${BASE}/callback/youtube`, response_type: "code",
    scope: YT_SCOPES, access_type: "offline", prompt: "consent select_account", include_granted_scopes: "true", state,
  });
  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, 302);
}

async function ytCallback(u: URL) {
  const account = await checkState(u.searchParams.get("state"), "youtube");
  if (u.searchParams.get("error")) return page("Not connected", u.searchParams.get("error")!, 400);
  const t = await form("https://oauth2.googleapis.com/token", {
    code: u.searchParams.get("code")!, client_id: (await secret("youtube_client_id"))!,
    client_secret: (await secret("youtube_client_secret"))!, redirect_uri: `${BASE}/callback/youtube`, grant_type: "authorization_code",
  });
  if (!t.scope?.includes("youtube.upload")) return page("Almost", "Please tick every permission box and try the link again.", 400);
  const ch = await getJson("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", t.access_token);
  const c = ch.items?.[0];
  if (!c) return page("No channel", "That Google account has no YouTube channel. Pick the channel's account and try again.", 400);
  await saveAccount({ account, platform: "youtube", external_id: c.id, name: c.snippet.title,
    access_token: t.access_token, refresh_token: t.refresh_token ?? null, token_expires_at: inSeconds(t.expires_in) });
  return page("✅ Connected", `YouTube channel <b>${c.snippet.title}</b> is connected as “${account}”. You can close this page.`);
}

async function ytToken(a: any) {
  if (a.token_expires_at && new Date(a.token_expires_at).getTime() > Date.now() + 120_000) return a.access_token;
  const t = await form("https://oauth2.googleapis.com/token", {
    client_id: (await secret("youtube_client_id"))!, client_secret: (await secret("youtube_client_secret"))!,
    refresh_token: a.refresh_token, grant_type: "refresh_token",
  });
  await sql`update social.accounts set access_token = ${t.access_token}, token_expires_at = ${inSeconds(t.expires_in)}, updated_at = now()
            where account = ${a.account} and platform = 'youtube'`;
  return t.access_token;
}

// ---------- OAuth: Instagram (Instagram API with Instagram Login) ----------
async function igConnect(state: string) {
  await checkState(state, "instagram");
  const q = new URLSearchParams({
    client_id: (await secret("instagram_app_id"))!, redirect_uri: `${BASE}/callback/instagram`,
    response_type: "code", scope: IG_SCOPES, state,
  });
  return Response.redirect(`https://www.instagram.com/oauth/authorize?${q}`, 302);
}

async function igCallback(u: URL) {
  const account = await checkState(u.searchParams.get("state"), "instagram");
  if (u.searchParams.get("error")) return page("Not connected", u.searchParams.get("error_description") ?? "", 400);
  const appSecret = (await secret("instagram_app_secret"))!;
  const short = await form("https://api.instagram.com/oauth/access_token", {
    client_id: (await secret("instagram_app_id"))!, client_secret: appSecret, grant_type: "authorization_code",
    redirect_uri: `${BASE}/callback/instagram`, code: u.searchParams.get("code")!.replace(/#_$/, ""),
  });
  const long = await getJson(`https://graph.instagram.com/access_token?${new URLSearchParams({
    grant_type: "ig_exchange_token", client_secret: appSecret, access_token: short.access_token })}`);
  const me = await getJson(`${IG}/me?fields=user_id,username&access_token=${long.access_token}`);
  await saveAccount({ account, platform: "instagram", external_id: String(me.user_id), name: me.username,
    access_token: long.access_token, refresh_token: null, token_expires_at: inSeconds(long.expires_in) });
  return page("✅ Connected", `Instagram <b>@${me.username}</b> is connected as “${account}”. You can close this page.`);
}

async function igToken(a: any, force = false) {
  const left = a.token_expires_at ? new Date(a.token_expires_at).getTime() - Date.now() : 0;
  if (!force && left > 15 * 86400_000) return a.access_token;
  const t = await getJson(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${a.access_token}`);
  await sql`update social.accounts set access_token = ${t.access_token}, token_expires_at = ${inSeconds(t.expires_in)}, updated_at = now()
            where account = ${a.account} and platform = 'instagram'`;
  return t.access_token;
}

// ---------- publishing ----------
const setPost = (id: string, f: Record<string, unknown>) =>
  sql`update social.posts set ${sql({ ...f, updated_at: new Date() })} where id = ${id}`;

async function loadPost(id: string) {
  const r = await sql`select p.*, a.access_token, a.refresh_token, a.token_expires_at, a.external_id as account_external_id
                      from social.posts p join social.accounts a using (account, platform) where p.id = ${id}`;
  if (!r[0]) throw new Error("post not found");
  return r[0];
}

async function publishYouTube(p: any) {
  const token = await ytToken(p);
  const { data, error } = await sb.storage.from(BUCKET).download(p.video_path);
  if (error) throw new Error(`download ${p.video_path}: ${error.message}`);
  const bytes = new Uint8Array(await data.arrayBuffer());
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(bytes.length) },
    body: JSON.stringify({
      snippet: { title: (p.title ?? "").slice(0, 100), description: p.caption ?? "", categoryId: "23" },
      status: { privacyStatus: p.privacy, selfDeclaredMadeForKids: false },
    }),
  });
  if (!init.ok) throw new Error(`YouTube init → ${init.status} ${await init.text()}`);
  const up = await fetch(init.headers.get("Location")!, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: bytes });
  const v = await up.json();
  if (!up.ok) throw new Error(`YouTube upload → ${up.status} ${JSON.stringify(v.error ?? v)}`);
  await setPost(p.id, { status: "published", external_id: v.id, url: `https://youtube.com/shorts/${v.id}`, error: null });
}

async function igFinish(p: any, token: string, maxWaitMs: number) {
  const until = Date.now() + maxWaitMs;
  while (true) {
    const s = await getJson(`${IG}/${p.container_id}?fields=status_code,status&access_token=${token}`);
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram processing ${s.status_code}: ${s.status}`);
    if (Date.now() > until) return; // still processing; social.post_status() nudges it later
    await new Promise((r) => setTimeout(r, 5000));
  }
  const pub = await form(`${IG}/me/media_publish`, { creation_id: p.container_id, access_token: token });
  const m = await getJson(`${IG}/${pub.id}?fields=permalink&access_token=${token}`);
  await setPost(p.id, { status: "published", external_id: pub.id, url: m.permalink, error: null });
}

async function publishInstagram(p: any) {
  const token = await igToken(p);
  const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(p.video_path, 7200);
  if (error) throw new Error(`signed url ${p.video_path}: ${error.message}`);
  const c = await form(`${IG}/me/media`, {
    media_type: "REELS", video_url: data.signedUrl, caption: p.caption ?? "", share_to_feed: "true", access_token: token,
  });
  await setPost(p.id, { status: "processing", container_id: c.id });
  await igFinish({ ...p, container_id: c.id }, token, 110_000);
}

async function runPublish(id: string) {
  try {
    const p = await loadPost(id);
    await setPost(id, { status: "uploading", error: null });
    if (p.platform === "youtube") await publishYouTube(p);
    else await publishInstagram(p);
  } catch (e) {
    await setPost(id, { status: "failed", error: String((e as Error).message ?? e).slice(0, 2000) });
  }
}

// ---------- public info pages (linked from the Google / Meta consent screens) ----------
function infoPage(path: string) {
  const pages: Record<string, [string, string]> = {
    "/": ["Gus Publisher",
      "Gus Publisher is a private tool that uploads videos to YouTube channels and Instagram accounts owned by its operator. It is not offered to the public."],
    "/privacy": ["Privacy policy",
      "Gus Publisher only accesses the YouTube channels and Instagram accounts that their owner connects. It stores the login tokens those services issue and the videos the owner uploads, and uses them only to publish the owner's own videos. Nothing is sold or shared with third parties. To remove access, revoke it in your Google or Instagram account settings, or contact the operator through the channel's About page."],
    "/terms": ["Terms of service",
      "Gus Publisher is a personal tool provided as-is for its operator's own accounts. Use of YouTube and Instagram through it is also subject to those services' own terms."],
  };
  const [title, body] = pages[path];
  return page(title, body);
}

// ---------- router ----------
Deno.serve(async (req) => {
  const u = new URL(req.url);
  const path = u.pathname.replace(/^.*?\/social/, "") || "/";
  try {
    if (req.method === "GET") {
      if (path === "/connect/youtube") return await ytConnect(u.searchParams.get("state") ?? "");
      if (path === "/connect/instagram") return await igConnect(u.searchParams.get("state") ?? "");
      if (path === "/callback/youtube") return await ytCallback(u);
      if (path === "/callback/instagram") return await igCallback(u);
      if (path === "/" || path === "/privacy" || path === "/terms") return infoPage(path);
      return json({ error: "not found" }, 404);
    }
  } catch (e) {
    return page("Something went wrong", String((e as Error).message ?? e), 400);
  }

  const key = req.headers.get("x-social-key") ?? "";
  const admin = await secret("social_admin_key");
  if (!admin || !safeEqual(key, admin)) return json({ error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));

  try {
    if (path === "/upload-url") {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(body.path, { upsert: true });
      if (error) throw error;
      return json(data);
    }
    if (path === "/publish") {
      EdgeRuntime.waitUntil(runPublish(body.post_id)); // keep working after replying to pg_net
      return json({ queued: body.post_id }, 202);
    }
    if (path === "/finish") {
      const p = await loadPost(body.post_id);
      if (p.status === "processing" && p.platform === "instagram") {
        try { await igFinish(p, await igToken(p), 20_000); }
        catch (e) { await setPost(p.id, { status: "failed", error: String((e as Error).message ?? e) }); }
      }
      return json({ ok: true });
    }
    if (path === "/refresh") {
      const rows = await sql`select * from social.accounts where platform = 'instagram'`;
      const out: Record<string, string> = {};
      for (const a of rows) {
        try { await igToken(a, true); out[a.account] = "refreshed"; } catch (e) { out[a.account] = String(e); }
      }
      return json(out);
    }
    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
