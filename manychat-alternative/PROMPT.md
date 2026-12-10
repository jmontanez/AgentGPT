# The build prompt (reconstructed)

Source: @aja.ackon's reel "I rebuilt ManyChat with Claude, for free" (instagram.com/reel/Dgu1qu_hWgf).
His full prompt is only sent to people who comment "MANYCHAT". The reel shows parts of it on screen,
so this version keeps those parts word for word (marked ✱) and fills in the rest to match.
The code in this folder is what this prompt produces, so you can skip straight to README.md.

Paste everything below the line into Claude Code.

---

✱ Build me a free ManyChat alternative for my Instagram account. I'm not a developer, so keep it simple, give me every file in full, and explain anything I have to do in plain English.

WHAT IT DOES
✱ 1. When someone comments a keyword on ANY of my posts, it sends them a private DM (with a link button) and replies publicly to their comment.
2. When someone DMs me a keyword, it DMs them back the same thing.
3. Keywords and replies live in one simple file (rules.json) I can edit without touching code. Each rule has: name, keywords, which posts it applies to ("any" or a list of post IDs), a few public reply variations to rotate through, and the DM text plus an optional button (title + URL).

STACK
- Hosted free on Vercel (plain serverless functions, no framework, no npm packages).
- Supabase (free) to remember what's been handled, store the refreshed token and keep a log.
- Instagram API with Instagram Login (graph.instagram.com). Permissions: instagram_business_basic, instagram_business_manage_comments, instagram_business_manage_messages.

INSTAGRAM API CALLS TO USE
- Webhook comment payload gives {id,message,from,created_time} (comment id, text, from {id, username}, media {id}).
✱ - Private reply to a comment: POST /me/messages with {"recipient": {"comment_id": "..."}, "message": {...}}
✱ - Public reply to a comment: POST /{comment-id}/replies with {"message": "..."}
✱ - Link button: "message": {"attachment": {"type":"template", "payload": {"template_type":"button","text":"...","buttons":[{"type":"web_url","url":"...","title":"..."}]}}}. If the button is rejected, resend as plain text with the link.
- Token refresh: GET /refresh_access_token?grant_type=ig_refresh_token&access_token=...

ROUTES
- GET /api/webhook: answer Meta's verification (hub.challenge) when hub.verify_token matches VERIFY_TOKEN.
- POST /api/webhook: check the X-Hub-Signature-256 header with my app secret, handle "comments" and "messages" events, and always return 200 quickly.
✱ - GET /api/cron (protected by CRON_SECRET): check my last few posts for comments the webhook missed (last 7 days only) and handle new incoming messages. Once a week, refresh the token and save the new one (always prefer the saved token over IG_ACCESS_TOKEN). Finish well inside 60 seconds.
✱ - GET /api/log?key=CRON_SECRET: a simple, readable HTML page with the last 100 events (time, @username, what they said, rule, result, error) and the current status (DRY_RUN on or off, started_at, last poll time).
✱ - GET /privacy: a short privacy policy page (Meta asks for one before an app can be published). Add a rewrite in vercel.json so /privacy works.

SO INSTAGRAM DOESN'T BAN ME
- DRY_RUN=true by default: log what it would do, send nothing, until I switch it off.
- Never reply to the same comment twice (webhook retries + polling must not double-send).
- Ignore my own comments and my own DMs (my public replies trigger webhooks too, so this prevents loops).
- One DM per person per rule per 24 hours.
- Cap at 60 DMs per hour.
- Small random delay before each send, and rotate the public reply text so it isn't identical every time.

WHAT I NEED FROM YOU
- Every file in full, a supabase.sql to paste into Supabase, a .env.example, and a test I can run that fakes Meta's webhooks.
- Step-by-step instructions: creating the Meta developer app, turning on comments and messages, connecting my Instagram account, getting the token, setting up the webhook, adding env vars in Vercel, and how to test with DRY_RUN before going live.
- When I tell you the Meta app is connected, deploy it for me.
