// Runs on a schedule: catches any comments the webhook missed, and refreshes the token weekly.
import { recentMedia, mediaComments, refreshToken } from "../lib/ig.js";
import { handleComment } from "../lib/handle.js";
import { getState, setState } from "../lib/store.js";

const authorized = (request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const u = new URL(request.url);
  return request.headers.get("authorization") === `Bearer ${secret}` || u.searchParams.get("key") === secret;
};

export async function GET(request) {
  if (!authorized(request)) return new Response("unauthorized", { status: 401 });
  const started = Date.now();
  const out = { polled_comments: 0, token: "not due", errors: [] };

  if (!(await getState("started_at"))) await setState("started_at", new Date().toISOString());

  // 1) Backup poll: last few posts, comments from the last 7 days (private replies expire after 7 days).
  try {
    const weekAgo = Date.now() - 7 * 86400_000;
    for (const media of await recentMedia(Number(process.env.POLL_POSTS || 5))) {
      if (Date.now() - started > 45_000) break; // finish well inside 60 seconds
      for (const c of await mediaComments(media.id)) {
        if (Date.parse(c.timestamp) < weekAgo) continue;
        out.polled_comments++;
        await handleComment({ id: c.id, text: c.text, fromId: c.from?.id, username: c.from?.username || c.username, mediaId: media.id });
      }
    }
  } catch (e) {
    out.errors.push(`poll: ${e.message}`);
  }
  await setState("last_poll_at", new Date().toISOString()).catch(() => {});

  // 2) Weekly token refresh (long-lived tokens expire after 60 days).
  try {
    const last = await getState("token_refreshed_at");
    if (!last || Date.now() - Date.parse(last) > 7 * 86400_000) {
      await refreshToken();
      out.token = "refreshed";
    }
  } catch (e) {
    out.errors.push(`token: ${e.message}`);
  }

  return Response.json(out);
}
