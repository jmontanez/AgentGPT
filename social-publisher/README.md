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

### Instagram (Meta for Developers)

1. Create an app at developers.facebook.com, choose **Other** and then **Business**.
2. Add the **Instagram** product, then go to *API setup with Instagram login*.
3. Under *Set up Instagram business login*, add the Instagram redirect URI above.
4. Under **App roles → Roles**, add `gus_learnsnothing` as an **Instagram Tester**. Then accept the invite in the Instagram app under Settings → Website permissions → Apps and websites → Tester invites.
5. The account must be a professional (Creator or Business) account.
6. Save the **Instagram app ID** and **Instagram app secret** (from the Instagram product page, not the Facebook app ID):
   ```sql
   select vault.create_secret('<instagram app id>', 'instagram_app_id');
   select vault.create_secret('<instagram app secret>', 'instagram_app_secret');
   ```

The app can stay in Development mode as long as you only post to accounts that have a role on it.
