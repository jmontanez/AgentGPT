# Gus: animated shorts

A faceless channel of animated shorts about funny, relatable moments, starring **Gus**, a small orange guy who never learns. Each episode is about 30 seconds in 9:16 format for YouTube Shorts, Instagram Reels and TikTok.

## How an episode gets made

1. **Script**: Claude writes 6–9 short lines, each one a scene. The narrator stays deadpan and the visuals carry the joke.
2. **Voice**: a vidIQ voiceover (George, a warm British storyteller voice) is generated from those lines with `scriptLines`, which returns the start time of every line.
3. **Animation**: Claude writes `epXX/scene.html`, a canvas where `draw(t)` renders any moment of the video. Scene changes are timed to the voiceover lines, and captions highlight words as they are spoken.
4. **Render**: `node render.js epXX <seconds>` renders every frame in headless Chromium and muxes the voiceover with ffmpeg into `epXX/final.mp4`.

## Character sheet: Gus

- Round orange body (`#ff8a3d`), thick dark outline, two-strand hair tuft, pink cheeks
- Big googly eyes. His moods are happy, smug, tired, shocked, sleep and zombie.
- Personality: confident in his own bad decisions and has never learned anything
- Every episode ends with "Gus has learned nothing" or something like it, then "Follow for more Gus."

## Episode 1: One More Episode

**YouTube Shorts title:** Gus said "just one more episode" 😐 #shorts
**IG / TikTok caption:**
> it's always "just one more" until the alarm goes off 💀 tag the friend who does this
> #relatable #funny #animation #netflix #sleepschedule #cartoon

Post at the same time on all three platforms. Pin a comment that asks "what time did YOU fall asleep last night?" to get replies.

## Episode 2: The Fridge (posted)

Gus opens the fridge, finds nothing, checks 14 more times, then eats the freezer's one ice cube.
**YouTube:** https://youtube.com/shorts/g6DQfxUFgQw — title `Gus checked the fridge 14 times 😐 #shorts`

## Episode 3: The Goodbye (featuring Pip)

**Pip** is Gus's friend: mint green, round glasses, curly hair (`PIP` options in `ep03/scene.html`).
Gus and Pip say goodbye, then walk the same way, say bye again at the corner, both turn left, and end up on the same bus.
**YouTube title:** `We said bye 3 times and got on the same bus 😐 #shorts`
**Caption:**
> tag the friend you've done this with 💀
> #relatable #funny #animation #cartoon #awkward #friends

## Next episode ideas

2. Gus says "I'll start the diet Monday" (it's Monday)
3. Gus replies "on my way" while still in bed
4. Gus rehearses a phone call, then the person picks up
5. Gus checks his bank account after "just a few small purchases"
6. Gus hears his own voice on a recording
7. Gus waves back at someone who was waving at the person behind him
8. Gus walks into a room and forgets why
9. Gus watches a 10-minute tutorial and becomes an expert
10. Gus sets 9 alarms and sleeps through all of them
