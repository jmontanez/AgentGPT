# social: post videos to YouTube and Instagram from SQL

This lives in the `ai-social-agents` Supabase project, next to the `yt.*` research functions.

- **Database:** the `social` schema holds the `accounts` and `posts` tables plus the SQL functions below. Tokens are only reachable from the database itself, not from the public API.
- **Edge function:** `social` (source in `functions/social/index.ts`) does the OAuth logins and the uploads.
- **Storage:** videos go in the private `social-media` bucket.
- **Secrets:** stored in Vault, like `youtube_api_key`.

## Use

```sql
-- 1. Get a link to put a video in storage, then PUT the mp4 to it
select social.upload_url('gus/ep02-fridge.mp4');

-- 2. Post it to every connected platform for the account (returns one row per platform)
select id, platform, status from social.publish(
  'gus', 'gus/ep02-fridge.mp4',
  'Gus opened the fridge 14 times 😐 #shorts',          -- YouTube title
  'the food did not appear 💀 #relatable #funny #animation'  -- description / IG caption
);

-- 3. Check how it went (status: queued → uploading → processing → published | failed)
select status, url, error from social.post_status('<post id>');

-- Connected accounts
select * from social.accounts_list();
```

Options: `p_platforms => array['instagram']` posts to one platform only, and `p_privacy => 'unlisted'` or `'private'` sets YouTube visibility.

## Schedule posts

```sql
select social.schedule('gus', 'gus/ep07.mp4', '<title>', '<caption>', '2026-12-07 17:00 America/New_York');
select * from social.queue_list();           -- add true to include posted/failed
select social.unschedule('<queue id>');
```

The `social-post-queue` cron job runs every 10 minutes and calls `social.publish` for anything due. A failure is recorded in the queue's `error` column.

If a post is handed to the publisher but never picked up (still `queued` after 10 minutes), the same cron job sends it again, up to 3 times (`social.posts.retries`). This was added after the Dec 6 post stalled on a slow database connection and was lost.

## Connect an account (once per account)

```sql
select social.connect_link('youtube', 'gus');    -- open the link and pick the Gus channel
select social.connect_link('instagram', 'gus');  -- open the link and log in as gus_learnsnothing
```

Each link is valid for 1 hour. Instagram tokens are refreshed automatically every Monday by the `social-refresh-tokens` cron job.

## One-time setup: developer apps

Redirect URIs:
- YouTube: `https://hixdlykszbcerlccvhkq.supabase.co/functions/v1/social/callback/youtube`
- Instagram: `https://hixdlykszbcerlccvhkq.supabase.co/functions/v1/social/callback/instagram`

### YouTube (Google Cloud Console)

1. Use the project that holds your `youtube_api_key`. Make sure **YouTube Data API v3** is enabled.
2. Set up the **OAuth consent screen** (Google Auth Platform):
   - User type: External
   - Scopes: `youtube.upload` and `youtube.readonly`
   - Under **Audience**, click **Publish app** so it moves to *In production*. Apps left in Testing lose their login every 7 days. You'll see an "unverified app" warning when you connect, which is fine for your own channels.
3. Under **Credentials**, create an **OAuth client ID** of type *Web application*, with the YouTube redirect URI above.
4. Save the ID and secret in the SQL editor:
   ```sql
   select vault.create_secret('<client id>', 'youtube_client_id');
   select vault.create_secret('<client secret>', 'youtube_client_secret');
   ```
5. **Required for public videos:** Google locks videos uploaded through unverified API projects as *private*. Submit the free *YouTube API Services Audit and Quota Extension* form for this project. Until it's approved, upload with `p_privacy => 'private'` and publish by hand in YouTube Studio.

### Instagram (Meta for Developers, "API setup with Unified login")

New Meta apps only offer Unified login, which works through Facebook Login for Business. No Facebook Page is needed.

1. Create the app with the use case **Manage messaging & content on Instagram**. It must be attached to a business portfolio (Gus Publisher is under Timecrumbs).
2. Go to **Use cases → Customize → API setup with Unified login** and create a configuration:
   - Login variation: **General**
   - Access token: **System-user access token**, expiry **Never**
   - Assets: **Instagram accounts** → `gus_learnsnothing` only
   - Permissions: `instagram_basic`, `instagram_content_publish`
3. Add the Instagram redirect URI above wherever the dashboard asks for a redirect or OAuth redirect URI: the configuration form, and/or Facebook Login for Business → Settings → Valid OAuth Redirect URIs.
4. Save three Vault secrets:
   - **App ID** (top of the dashboard)
   - **App secret** (App settings → Basic)
   - **Configuration ID**
   ```sql
   select vault.create_secret('<app id>', 'instagram_app_id');
   select vault.create_secret('<app secret>', 'instagram_app_secret');
   select vault.create_secret('<configuration id>', 'instagram_config_id');
   ```

The app can stay in Development mode for accounts that have a role on it.
