# CLAUDE.md

## Arsenal: tools we use

### Watching videos Jason posts

Whenever Jason posts a video link (Instagram, TikTok, YouTube) in chat, watch it before replying. Don't guess what it shows from the URL or caption.

1. **Resolve share links first.** `instagram.com/share/...` links are rejected by the watch tools. Get the real Reel URL from the redirect:
   ```bash
   curl -sIL -A "Mozilla/5.0" "<share-url>" | grep -i '^location'
   ```
   Use the `https://www.instagram.com/reel/<shortcode>/` part and drop the query string. TikTok short links (`vm.tiktok.com`, `tiktok.com/t/...`) work as they are.
2. **Watch it:**
   - Short-form (Reels, TikToks, Shorts): `mcp__vidIQ__vidiq_watch_shortform_content` with the full URL. It returns an `mcpJobId`; poll `mcp__vidIQ__vidiq_job_poll` until `status` is `completed`. Costs 10 vidIQ credits.
   - Long-form YouTube: `mcp__vidIQ__vidiq_video_watch`.
   - Fallback or second opinion: `mcp__Socialgpt__analyze_post(post_url)`, then `mcp__Socialgpt__get_video_analysis(platform, post_id)`. Keep retrying while it says `pending`. Instagram only works for public Business/Creator accounts.
3. **Report back:** what the video shows (hook, scene by scene), what it teaches or claims, and anything worth adding to this arsenal or acting on.

### Other video tools (from the 2026-12-04 Reel "Give ChatGPT & Claude eyes")

We haven't set these up. They're options in case vidIQ and SocialGPT can't handle a video:
- **ScrapeCreators**: an API that downloads the actual video file from IG, TikTok or YouTube.
- **SupaData**: an API for transcripts, metadata and structured data from social videos (100 free requests).
- **Claude Code Video Vision** (free, on GitHub): splits a video into still frames plus a timestamped transcript so Claude can see what happens on screen.
