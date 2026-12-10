// Meta requires a privacy policy URL before the app can go live. Served at /privacy.
export function GET() {
  const name = process.env.BUSINESS_NAME || "This account";
  const contact = process.env.CONTACT_EMAIL || "the account owner via Instagram DM";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy Policy</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 16px}</style></head><body>
<h1>Privacy Policy</h1>
<p>${name} uses a small automation to reply to Instagram comments and messages that contain specific keywords.</p>
<h2>What we collect</h2><p>When you comment on our posts or message us, we receive your Instagram username, user ID and the text you sent. We store this only to send you the reply you asked for and to avoid messaging you twice.</p>
<h2>How we use it</h2><p>Only to reply to you. We do not sell or share your data, and we do not use it for advertising.</p>
<h2>Retention and deletion</h2><p>Logs are kept for up to 90 days. To have your data deleted, contact ${contact}.</p>
</body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
