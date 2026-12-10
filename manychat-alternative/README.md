# Instagram DM bot (free ManyChat replacement)

Someone comments a keyword (like **MANYCHAT**) on any of your posts → they get a DM with a link button, plus a public "check your DMs" reply. DMing the keyword works too. Runs 24/7 on Vercel + Supabase, both free.

- Edit keywords and messages in **`rules.json`**. Change the placeholder link before going live.
- Watch what it's doing at **`/api/log?key=YOUR_CRON_SECRET`**.
- The prompt this is built from is in **`PROMPT.md`**.

## Setup (about 30 minutes, once)

Your Instagram must be a **Professional** account (Creator or Business). Settings → Account type.

### 1. Supabase (database)
1. Create a free project at supabase.com.
2. SQL Editor → New query → paste `supabase.sql` → Run.
3. Project Settings → API: copy the **Project URL** and the **service_role** key.

### 2. Meta developer app
1. Go to developers.facebook.com → My Apps → Create app → use case **"Manage messaging & content on Instagram"**.
2. In the app: Instagram → **API setup with Instagram login**.
3. Under "Generate access tokens", click **Add account** and log into your Instagram. Then **Generate token**. Copy it → `IG_ACCESS_TOKEN`. The number shown next to your account is `IG_USER_ID`.
4. On the same page, copy the **Instagram app secret** → `IG_APP_SECRET`.
5. Permissions needed: `instagram_business_basic`, `instagram_business_manage_comments`, `instagram_business_manage_messages`.
6. In the Instagram app on your phone: Settings → Messages and story replies → Message controls → Connected tools → turn on **Allow access to messages**.

### 3. Deploy to Vercel
1. Push this folder to its own GitHub repo (or `vercel` from this folder with the Vercel CLI).
2. vercel.com → Add New Project → import it. No build settings needed.
3. Project → Settings → Environment Variables: add everything in `.env.example`. Keep `DRY_RUN=true` for now. Make up random strings for `VERIFY_TOKEN` and `CRON_SECRET`.
4. Redeploy. Your URL will look like `https://your-bot.vercel.app`.

### 4. Connect the webhook
1. Meta app → Instagram → API setup → **Configure webhooks**:
   - Callback URL: `https://your-bot.vercel.app/api/webhook`
   - Verify token: your `VERIFY_TOKEN`
2. Click Verify and save, then **subscribe** to `comments` and `messages`.
3. App settings → Basic: Privacy Policy URL = `https://your-bot.vercel.app/privacy`.

### 5. Test, then go live
1. From a **different** Instagram account, comment `manychat` on one of your posts.
2. Open `/api/log?key=YOUR_CRON_SECRET`. You should see a blue `dry_run` row. That means it saw the comment and would have replied.
3. Happy? Set `DRY_RUN=false` in Vercel and redeploy. Comment again from another account (a new comment; each comment is only handled once). You should get the DM.

**Before strangers can trigger it**, the Meta app has to be switched to **Live** (top of the app dashboard). In Development mode only people with a role on the app get replies. Going Live for your own account normally only needs the privacy URL and the app's basic settings; if Meta asks for App Review for the permissions, submit a screen recording of this flow.

## Safety rules built in (so Instagram doesn't flag you)
- **DRY_RUN** on by default.
- Each comment/DM is handled **once**, even if Meta retries.
- Ignores your own comments and DMs (no reply loops).
- One DM **per person per rule per 24h** (`COOLDOWN_HOURS`).
- Max **60 DMs/hour** (`MAX_DMS_PER_HOUR`).
- Random 0–2.5s delay before sends, rotating public replies.
- Private replies follow Instagram's rule: one per comment, within 7 days.

## Background job
`vercel.json` runs `/api/cron` once a day (the free Vercel plan allows daily). It catches comments the webhook missed and refreshes your token every 7 days (tokens die after 60 days if never refreshed). For more frequent backup checks, point a free service like cron-job.org at `https://your-bot.vercel.app/api/cron?key=YOUR_CRON_SECRET` every 15 minutes.

## Adding a new CTA
Copy a rule in `rules.json`, change `name`, `keywords`, `dm.text` and `dm.button.url`, set `"enabled": true`, push. To limit a rule to one post, put that post's media ID in `posts` (you can see IDs in the log or via the API); otherwise use `"any"`.

## Test offline
`npm test` fakes Meta's webhooks and the Instagram API and checks the whole flow (verification, signatures, dry run, button + fallback, duplicates, cooldown, loops, DM keywords).
