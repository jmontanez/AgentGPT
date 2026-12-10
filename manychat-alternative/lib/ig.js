// Thin wrapper around the Instagram Graph API (Instagram API with Instagram Login).
import { getState, setState } from "./store.js";

const GRAPH = "https://graph.instagram.com/v21.0";

// Always prefer the saved (refreshed) token over the one in the env var.
export async function getToken() {
  return (await getState("ig_token")) || process.env.IG_ACCESS_TOKEN;
}

async function call(method, path, body) {
  const token = await getToken();
  const r = await fetch(`${GRAPH}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `HTTP ${r.status}`);
  return j;
}

// Turn a rule's "dm" config into a Graph API message object.
export function buildMessage(dm) {
  if (dm.button?.url) {
    return {
      attachment: {
        type: "template",
        payload: {
          template_type: "button",
          text: dm.text.slice(0, 640),
          buttons: [{ type: "web_url", url: dm.button.url, title: (dm.button.title || "Open").slice(0, 20) }],
        },
      },
    };
  }
  return { text: dm.text };
}

// Plain-text version used if the button card is rejected.
export function fallbackMessage(dm) {
  return { text: dm.button?.url ? `${dm.text}\n\n${dm.button.url}` : dm.text };
}

// Private reply: a DM sent in response to a comment (only allowed once per comment, within 7 days).
export const privateReply = (commentId, message) =>
  call("POST", "/me/messages", { recipient: { comment_id: commentId }, message });

// Normal DM to someone who messaged us (inside the 24h window).
export const sendDM = (userId, message) =>
  call("POST", "/me/messages", { recipient: { id: userId }, message });

// Public reply under the comment.
export const publicReply = (commentId, text) =>
  call("POST", `/${commentId}/replies`, { message: text });

export const recentMedia = (limit = 5) =>
  call("GET", `/me/media?fields=id,timestamp,permalink&limit=${limit}`).then((j) => j.data || []);

export const mediaComments = (mediaId) =>
  call("GET", `/${mediaId}/comments?fields=id,text,timestamp,username,from&limit=50`).then((j) => j.data || []);

// Long-lived tokens last 60 days; refreshing gives a fresh 60 days.
export async function refreshToken() {
  const token = await getToken();
  const r = await fetch(
    `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`
  );
  const j = await r.json();
  if (!j.access_token) throw new Error(j.error?.message || "token refresh failed");
  await setState("ig_token", j.access_token);
  await setState("token_refreshed_at", new Date().toISOString());
  return j;
}
