# Gus: animated shorts

A faceless channel of animated shorts about funny, relatable moments, starring **Gus**, a small orange guy who never learns. Episodes 1–3 are about 30 seconds; from episode 4 on they run about 60 seconds, in 9:16 format for YouTube Shorts, Instagram Reels and TikTok.

## How an episode gets made (v2, episode 4 on)

1. **Story**: about 60 seconds. Open on a hook that raises a question (3 A.M., wide awake), then flash back, escalate the joke 3 times, and end on a twist plus a callback.
2. **Voices**: one vidIQ voice per character, each generated with `scriptLines` (narrator George, Gus = Liam, Pip = Laura, waiter = Brian). Audio tags like `[whispers]` or `[panicked]` set the acting. The line clips are saved in `epXX/audio/` with their silence trimmed.
3. **Timeline**: `epXX/timeline.json` places every line, sound effect and ambience bed in time, and sets the music level and the moments where the music cuts out.
4. **Mix**: `node mix.js epXX` synthesizes the sound effects (bonks, record scratch, splash, phone buzz…), ducks the vidIQ music under speech and writes `mix.mp3`. It also writes `lip.js`, the mouth-opening value for each speaker 30 times a second, which drives the lip-sync.
5. **Animation**: `epXX/scene.html` uses the v2 rig (`rig.js`): walk cycles with legs, posable arms and hands (point, thumbs-up, open, phone), eyebrows, 12 moods, a 3/4 face turn, squash and stretch, plus camera moves, cuts, freeze frames and transitions.
6. **Render**: `node render.js epXX <seconds>` writes `epXX/final.mp4`.

From episode 5 on, shared helpers (captions, camera, stickers, chat screens, the bedroom set, the end card) live in `kit.js`, so each `scene.html` only holds that episode's sets and shots.

## Quality bar (every episode must pass before it's scheduled)

**Story**
- The premise is something most people have done themselves and would tag a friend over. If it needs explaining, it's out.
- A hook in the first 2 seconds: a question, a contradiction or an instantly familiar moment (3 A.M., "on my way!", a phone you're scared of).
- At least 3 escalations, each worse than the last, then a twist, then a callback or reversal at the end.
- 55–70 seconds, with no dead air: something changes on screen every 2–4 seconds.
- Pip (or another character) reacts. The reaction is often the funniest part.

**Picture**
- Check a contact sheet of every shot before rendering: no hands or props covering faces, no text covering faces, nobody cut off by the frame.
- Mouths move only when that character speaks. Close-ups for punchlines, a wide shot for reactions.
- On-screen text is short (3 words or fewer) and supports the joke rather than repeating the caption.

**Sound**
- Every punchline gets a sound effect or a music cut. The music drops out for awkward pauses.
- Captions show one sentence at a time and never cover a face.

**Final check**
- Watch the finished frames at the key beats. Only then upload and schedule.

## Posting a day

One post a day at **5 PM Eastern** (confirmed). Videos go out through the queue in the `social` schema. A cron job checks it every 10 minutes and posts anything that's due:

```sql
select social.schedule('gus', 'gus/ep07-xxx.mp4', '<title>', '<caption>', '2026-12-07 17:00 America/New_York');
select * from social.queue_list();          -- what's coming up
select social.unschedule('<queue id>');     -- pull one
```

The goal is to stay 2–3 episodes ahead so there is always time to review or replace a weak one.

**Daily check (automatic).** A scheduled task fires into the production session at 1:41 PM ET every day. It checks that today plus the next 3 days are queued and fixes any failed rows. If there's a gap, it makes new episodes using this README. Tonight's slot never goes empty: if nothing new is ready, something still posts. It also logs stats here. This exists because the queue ran dry after Dec 15, and nothing posted Dec 16–17. Ep 16 went out at 9 PM on Dec 18 to restart daily posting.

## How episodes 1–3 were made (v1)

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

## Episode 4: You Too (featuring Pip, about 60 seconds) (posted)

**YouTube:** https://youtube.com/shorts/ss_2akWUJ9U

It's 3 A.M. and Gus is still thinking about lunch. At the diner the waiter says "Enjoy your meal!" and Gus says "You too!" (freeze frame: the waiter is not eating). Gus tries to fix it, Pip tells him to stop talking, then the waiter comes back and Gus says "No thanks, love you!" Pip faceplants into the soup. On the way out, Gus pushes a PULL door four times in front of everyone, then starts another "you too" until Pip covers his mouth. Back at 3 A.M.: that lunch was six years ago, and Pip texts, "still thinking about the 'love you'?" Gus: "...yes."
**YouTube title:** `The waiter said "enjoy your meal" and I said "you too" 😐 #shorts`
**Caption:**
> the brain will replay this at 3am for the rest of your life 💀 tag the friend who was there
> #relatable #funny #animation #cartoon #awkward #cringe

## Episode 5: On My Way (about 57 seconds)

Pip texts "where are you?" and Gus replies "on my way!" from bed. Reality: six minutes hunting for a sock (it's on his head), "five minutes away!" from the shower, "just parking!" (Gus does not own a car), and three trips back for keys and a phone that was in his hand. He shows up 25 minutes late: "Traffic was crazy!" "You walked." One week later, Pip does it back to him.
**YouTube title:** `"On my way!" (I was still in bed) 😐 #shorts`
**Caption:**
> we all have a friend who does this. tag them 💀
> #relatable #funny #animation #cartoon #late #friends

## Episode 6: The Phone Call (about 68 seconds)

Gus has to book a dentist appointment by phone. He writes a script, rehearses for 40 minutes with Pip (holding a banana as a phone) and prays for voicemail. The receptionist picks up: "How can I help you?" "Good! How are you?" He asks to book "a teeth", answers "Tuesday?" when asked his date of birth, and nearly says "love you" again. Then he realizes he never said his name.
**YouTube title:** `I practiced a 30-second phone call for 40 minutes 😐 #shorts`
**Caption:**
> why is calling someone harder than the actual appointment 💀 tag the friend who makes you call for them
> #relatable #funny #animation #cartoon #anxiety #phonecall

## Episode 7: Five Minutes (about 61 seconds, scheduled Dec 7)

Gus will "just rest his eyes, five minutes." Alarm, snooze, "five minutes later" times three; the third time he throws the phone at the wall. Fast-forward: he wakes at 9:47 PM in the dark not knowing what year it is. Pip: "Dinner was at seven!" Gus, from bed: "On my way!" Now he's wide awake until 4 AM, so the next day he needs a nap, and the episode ends where it started.
**YouTube title:** `I'll just rest my eyes for 5 minutes 😴 #shorts`

## Episode 8: Pick Something (about 55 seconds, scheduled Dec 8)

Movie night. "Seen it." "Two hours long though." "Wait, go back. No, further." Not in the mood for something sad. 45 minutes in the snacks are gone; they try three more apps. An hour and ten minutes later they pick the first movie they saw. Pip is asleep in 4 minutes, Gus lasts 6. The next night: "Tonight, we pick fast." Two hours later they're covered in cobwebs, still scrolling.
**YouTube title:** `Picking a movie takes longer than the movie 🍿 #shorts`

## Episode 9: Monday (about 55 seconds, scheduled Dec 9)

Sunday: "Starting Monday, I'm eating healthy. New me." So Sunday is his last chance, and he eats everything ("Goodbye, pizza. I'll never forget you."). Monday, 7 AM: salad, headband, "I love leaves." 10 AM: someone brought donuts. "I'll just look at them." He does not. "One donut doesn't count," twice. By noon: four donuts that don't count. "Diet starts next Monday." So Sunday is his last chance. Again.
**YouTube title:** `The diet starts Monday. Every Monday. 🍩 #shorts`

## Episode 10: Small Purchases (about 55 seconds, scheduled Dec 10)

"This month, I'm saving." Day one: a $5 coffee ("basically free"). A snack, a phone case he does not need, a lamp shaped like a cat ("It was on sale, so technically I saved money"). Every purchase is small, so it doesn't count. End of the month: "Just a quick look." He does not look quickly. "Who is spending all my money?" It was Gus. Pip asks about dinner: "I can't. I'm saving." He orders $28 of takeout instead.
**YouTube title:** `It's just $5. That's basically free. 💸 #shorts`

## Episode 11: The Wave (about 56 seconds, scheduled Dec 11)

Someone waves; Gus waves back. They were waving at the person behind him. He turns the wave into a stretch, fixes his three hairs, checks his upside-down phone ("Very busy"), and walks past his own street so it looks like he meant to. 3 AM: "Why did I wave." Next day Pip waves at him. "Nice try."
**YouTube title:** `Waved back at someone who wasn't waving at me 👋 #shorts`

## Episode 12: Why Did I Come In Here (about 55 seconds, scheduled Dec 12)

Pip asks for scissors. Gus walks into the kitchen and has no idea why. He checks the fridge, twice, just in case. Back on the couch he remembers, walks back, and it's gone again. He walks back and forth "until my brain works." Forty minutes later he finds them and puts them in a drawer, where they belong. "Did you find the scissors?" "...What scissors?"
**YouTube title:** `Walked into the kitchen and forgot why 🧠 #shorts`

## What worked: Episode 5 review (Dec 8)

Episode 5 ("On My Way") got 14,187 views. Every other episode got 240 to 1,344. The views came in one wave over about 36 hours, then stopped at roughly 14K, which is how a YouTube test push looks. Engagement was low (67 likes, 0 comments, 0 shares), and that is probably why YouTube didn't push it further.

What Episode 5 did differently:
1. **It opened mid-conflict.** The first frame is Pip, annoyed, holding a text: "where are you?? movie starts in 10 min". The flops open on narration like "Gus is going to..." or "Gus has to...".
2. **The format was "what he says vs. what's really happening."** The lie appears on screen, then it cuts to the truth. Every gap between the two is a joke.
3. **The title quoted a line everyone has said, plus the truth in brackets:** `"On my way!" (I was still in bed)`.
4. **The ending looped back to the opening line.** "Where are you??" "On my way!" leads straight back into the start.
5. **The scenery was different.** A bright red cinema front stood out from the usual living-room shots.

Hashtags were NOT the difference. Episode 6 used the same hashtag set and got 1,141 views. The top shorts in this genre all use 3–6 basic hashtags (#relatable #funny #animation), and the Shorts feed decides by whether people swipe away, not by hashtags.

What the top animated shorts in this genre do (top 25 relatable animation shorts, last 90 days):
- **They're short.** Most are 11–40 seconds, while ours are 55–69 seconds.
- **They're built to be shared.** For example, pio the platypus uses titles like "Send this to a broke friend" and gets 5–23M views.
- **They repeat one series template.** RID's "Why are we scared of ___?" got 7–52M views.

Rules for new episodes:
- The first frame shows the conflict, ideally the other character's text or line on screen. No narrated setup.
- Use "says vs. reality" whenever the premise allows it.
- Title format: `"<line everyone says>" (<the truth>) <emoji> #shorts`.
- Aim for 35–45 seconds: 3 escalations, not 5. Cut the end card to about 1.5 seconds.
- End on a loop or a role reversal that echoes the opening line.
- Captions are lowercase and casual. They ask a question (to get comments) or say "send this to..." (to get shares).
- Hashtags: #shorts #relatable #funny #animation #cartoon plus one topic tag. Drop #gus.

## Breakout #2: Ep 19 "Not Hungry" (Dec 22 review)

Ep 19 got **5,017 views and 96 likes (1.9%) in 11 hours**. Recent episodes sit at about 1K views and 0.6–1.2% likes. Ep 9 (diet, 3.2K) and Ep 13 (milk, 2.1K) were the runners-up, and they're also food episodes. **Food + Gus vs. Pip + a counted escalation is the formula:**
- **One relatable food lie:** "I'm not hungry" or "just one bite."
- **Counted escalation with stickers:** FRY 1, FRY 2, A HANDFUL, plus a silly justification ("to even it out" or "so it's even").
- **Pip as the straight man:** flat face, one deadpan line ("You said you weren't hungry").
- **Gus defends himself shamelessly:** "I wasn't. Then I saw the fries."
- **Pip fights back the next day, and Gus wins anyway:** a loop that resets the joke.
- **Caption that asks for a tag:** "tag the friend who's 'not hungry'."
- **Same couch-and-coffee-table set:** viewers learn it fast.

**Plan:** for now, about every other episode is a food episode in this template (Ep 23 Christmas dinner, Ep 24 "Just a Bite" as a direct follow-up). Keep the title pattern `"<food lie>" (<what he ate>) <food emoji>`.

## Episode 13: Just Milk (about 34 seconds, scheduled Dec 13) — first episode built on the Episode 5 rules

Pip: "We're out of milk!" Gus: "I'll just grab milk!" He takes a whole cart for one milk. Cookies are on sale, so: cookies, chips, a pineapple, a pool noodle. "I'm being so efficient." Forty minutes later: $83. "Did you get the milk?" "...I got a pool noodle." Loop: "Okay! I'll just grab milk!" "Gus. No."
**YouTube title:** `"I'll just grab milk" (I came back with a pool noodle) 🥛 #shorts`

## Episode 14: Heading Out (about 41 seconds, scheduled Dec 14)

"Okay! I'm heading out!" He is not. Bye to the host, bye to the host's dog, then a brand new conversation at the door in his jacket. Pip is in the car, which is running. 45 minutes later: "Bye, everyone!" Everyone else leaves too, in the same direction, at the same speed. In the car, a text: "you forgot your leftovers!" "I'll just pop back in. Two seconds." Pip: "Noooo."
**YouTube title:** `"Okay, I'm heading out!" (45 minutes later) 👋 #shorts`

## Episode 15: I'll Reply Later (about 36 seconds, scheduled Dec 15)

Pip texts "are you coming saturday?" Gus: "I'll reply later." Read 2:14 PM, and Pip can see it. Day 2: the reply has to be perfect. Day 5: too late for a normal reply ("If I reply now it's weird, if I don't it's weirder"). He types "haha" and deletes it. Day 21: he hides from Pip behind cereal at the store. "My phone died. For three weeks." (It's buzzing in his hand.) "So are you coming Saturday?" "...I'll let you know later."
**YouTube title:** `"I'll reply later" (It's been 3 weeks) 📱 #shorts`

## Episode 16: First Alarm (about 33 seconds, posted Dec 18, 9 PM)

"Tomorrow I'm getting up on the first alarm." He sets nine, just in case. At 6 AM he snoozes, then alarms 2, 3 and 4 go off, then "five more minutes." He turns off alarm 9 in his sleep. It's 11:40. "Why didn't my alarm go off?" Pip: "It went off nine times. I heard all of them." Loop ending: "Okay. Tomorrow I'm setting ten."
**YouTube title:** `"I'll get up on the first alarm" (I set 9) ⏰ #shorts`

## Episode 17: The Tutorial (about 36 seconds, scheduled Dec 19)

The sink leaks. "Don't call anyone, I'll watch a tutorial." He watches a 10-minute video at 2x, so he's "basically a plumber." He tightens one thing, then another, then the wrong thing, and a geyser goes off. "This is part of the process." (It is not.) The plumber bills $200, plus the floor. "...But the tutorial was free." Then the toilet won't stop running. "Don't call anyone." Pip: "I'm calling the plumber."
**YouTube title:** `"Don't call anyone, I'll watch a tutorial" ($200 later) 🔧 #shorts`

## Episode 18: One Thing (about 36 seconds, scheduled Dec 20)

"Phone down after one thing." He checks the weather, then a dog on a skateboard, then how tall giraffes are ("HOW tall?"). Then a recipe he'll never make, then an old classmate's cousin's wedding ("Beautiful ceremony"; he's never met them). Each feed card gets a THING 1, 2, 3, 7 or 41 sticker while the phone clock ticks. 3:00 AM. Pip: "Why are you still awake?" "...I was just checking one thing." Loop ending: phone down, then back up.
**YouTube title:** `"Phone down after one thing" (it's 3 AM) 📱 #shorts`

## Episode 19: Not Hungry (about 35 seconds, scheduled Dec 21)

Pip is ordering food: "Want anything?" Gus: "No, I'm good. I'm not hungry." The food arrives and he asks, "Can I have one fry?" He eats fry 1, then fry 2, then a handful "to even it out." "These are really good, by the way." Now he's eating Pip's burger. Pip, holding the last fry: "You said you weren't hungry." "I wasn't. Then I saw the fries." The next day Pip orders two of everything. Loop ending: "Want anything?" "No thanks. I'm not hungry."
**YouTube title:** `"I'm not hungry" (eats all your fries) 🍟 #shorts`

## Episode 20: New Me (about 33 seconds, scheduled Dec 22)

"Starting today, I'm going to the gym. Every day." Day 1: he buys shoes ($120), an outfit ($80) and a one-gallon water bottle ($45). "You have to look the part." At the gym he takes a selfie and posts "day 1. no days off." (3 likes). "Okay. Great workout." He spent 4 minutes there and touched no machines. Pip: "You were there for four minutes." "Four very intense minutes." Day 2 it's raining. Loop ending: "Okay. I'll start Monday." This is a callback to the Ep 9 diet joke, timed for New Year's resolutions.
**YouTube title:** `"I'm going to the gym every day" (I lasted 4 minutes) 💪 #shorts`

## Episode 21: Gifts Early (about 34 seconds, scheduled Dec 23)

"This year, I'm buying all my gifts early." Dec 1: he makes a list. "Plenty of time." Dec 10: plenty of time. Dec 20: still plenty of time. Then the calendar hits DEC 23 (2 days left). "How bad can it be?" Everything is sold out, down to a tumbleweed. He shops at the gas station: jerky, an air freshener, a phone charger. Pip: "Is this... beef jerky?" "It's a festive beef jerky." Loop ending: "Next year, I'm buying all my gifts early." It posts on Dec 23, the day the story ends.
**YouTube title:** `"I'm buying gifts early this year" (it's Dec 23) 🎁 #shorts`

## Episode 22: Five Minutes, Tops (about 33 seconds, scheduled Dec 24)

**Cold-open test:** the first frame shows the end result. Gus is covered in tape among paper scraps, with stickers reading "HE SAID: 5 MINUTES" and "3 HOURS." Then it rewinds 3 hours. "Wrapping presents takes five minutes. Tops." The paper is too short, so he adds a second, different paper. He uses an entire roll of tape. The present is very obviously a guitar. "Nobody will guess." Pip: "Is that a guitar?" "...It's a surprise." Loop ending: PRESENTS LEFT: 11, and "Okay. Next one. Five minutes, tops."
**YouTube title:** `"Wrapping takes 5 minutes, tops" (3 hours later) 🎁 #shorts`

## Episode 23: Pacing Myself (about 34 seconds, scheduled Dec 25)

"I'm pacing myself this year. One small plate." Christmas dinner on the couch set: PLATE 2, PLATE 3 "for balance." "It's a holiday. Calories don't count." Pip: "Dessert is ready." "Oh, I couldn't. I'm so full." SLICE 1, SLICE 2, then FOOD COMA: "I need to lie down." Twenty minutes later, the loop ending: "...Are there any leftovers?"
**YouTube title:** `"I'm pacing myself this year" (3 plates, 2 pies) 🦃 #shorts`

## Episode 24: Just a Bite (about 33 seconds, scheduled Dec 26)

The Ep 19 template, made as a direct follow-up. Pip: "I got myself a pizza. Want some?" "No thanks. I'll just have a bite of yours." BITE 1, BIG BITE, THE CRUST "so it's even." "You weren't going to finish that, right?" Score: Pip 1, Gus 7. "That was MY pizza." "And it was delicious. Thank you for sharing." The next day Pip hides the pizza in the fridge, and Gus is already inside: "Ooh. Is this for me?"
**YouTube title:** `"Just one bite" (I ate 7 slices) 🍕 #shorts`

## Episode 25: Won't Touch Them (about 35 seconds, scheduled Dec 27)

Ep 19 template. Pip: "I'm saving these chips for the party tomorrow." Gus: "Got it. I won't touch them." At 11 PM: CHIP 1, CHIP 2, then A HANDFUL "so it looks normal." "I'll just fold the bag so she can't tell." The bag is empty, and he folds it anyway into a tiny square. On party day, Pip: "Why is the chip bag folded into a tiny square?" "...Party chips are smaller this year." Loop ending: Pip saves cookies for the next party, and Gus says "Got it. I won't touch them."
**YouTube title:** `"I won't touch them" (ate the whole bag) 🥔 #shorts`

## Episode 26: Half Each (about 36 seconds, scheduled Dec 28)

Ep 19 template. Pip: "I got a cake. Want to split it?" Gus: "Sure. Half each. I'll cut." His half is bigger, so he will "even it out": he bites his side, now hers is bigger, so he bites hers. The counter runs BITE 3 to BITE 10 until only crumbs are left. Pip: "Gus. Where is my half?" Gus: "Right there. Perfectly even." Loop ending: Pip has another cake, and Gus says "Sure. Half each. I'll cut."
**YouTube title:** `"Half each, I'll cut" (she got crumbs) 🍰 #shorts`

## Episode 27: Five Minutes (about 36 seconds, scheduled Dec 29)

The Ep 19 shape (Gus vs. Pip plus a counted escalation) without food. Pip: "We leave for the party in ten minutes, okay?" Gus: "Easy. I just need five minutes." Clock stickers count up: MINUTE 1 (sits down to put on socks, checks his phone), MINUTE 20 (picks a shirt), MINUTE 40 (back to shirt #1, with a pile of rejected shirts on the floor). Then "Where are my shoes?" and 2 HOURS LATER. Pip, in a party hat: "The party is over. They're cleaning up." Gus: "...Perfect. Now we beat the traffic." Loop ending: brunch tomorrow, "I just need five minutes."
**YouTube title:** `"I just need 5 minutes" (2 hours later) ⏰ #shorts`

## Episode 28: On My Way (about 35 seconds, scheduled Dec 30)

The Ep 19 shape without food. Pip texts, "Where are you? The movie starts in ten minutes." Gus: "On my way!" REALITY: he's on the couch in pajamas and a nightcap. An unread badge counts Pip's texts: TEXT 5 (he finds 1 sock), then TEXT 12 (he's still looking for sock #2). "Two minutes away! Parking now!" 40 MINUTES LATER, Pip is at his door: "You're wearing one sock." Gus: "...Traffic was crazy." Loop ending: next day, "Dinner's at seven." "On my way!"
**YouTube title:** `"On my way!" (still on the couch) 🛋️ #shorts`

## Episode 29: Midnight (about 38 seconds, scheduled Dec 31)

New Year's Eve. Pip: "Are you staying up for midnight this year?" Gus: "Midnight? Easy. I'm not even tired." Clock stickers count up: 8 PM (party hat, noisemaker, READY), 9 PM ("just for a second"), 9:30 (eyes close), then "I'm awake, I'm just resting my eyes" with Zs, and 9:47 PM OUT COLD. At 12:05 AM there's confetti, and Pip: "You missed it. Happy New Year." Gus: "...Nailed it." Loop ending: "Same time next year?" "Midnight? Easy."
**YouTube title:** `"Midnight? Easy" (asleep by 9:47) 🎉 #shorts`

## Episode 30: No More Snacks (about 37 seconds, scheduled Jan 1)

**Hook-frame test.** The first frame is the payoff: Gus inside the trash can eating a cookie, with "HE SAYS: NO MORE SNACKS / JAN 1, 12:11 AM" while Pip asks his resolution. Then "11 MINUTES EARLIER": "No more snacks. New year, new me." Clock stickers count up: 12:01 (throws out the chips, throws out the cookies), 12:05 (STARING at the trash), 12:10 ("STILL GOOD?"). "It's not snacking if it's from the trash. That's recycling." 12:11, CAUGHT. Pip: "Why are you in the trash can?" Gus: "...Last year's snacks don't count." Loop ending: next year's resolution, "No more snacks."
**YouTube title:** `"No more snacks this year" (lasted 11 minutes) 🗑️ #shorts`

## Format test A (Dec 29): shorter ending plus a comment prompt (ep26t, NOT posted)

**Research behind it:**
- **No retention curve is available.** The Gus channel isn't connected to vidIQ or SocialGPT, so the findings below use proxies.
- **Dead tail at the end.** Since Ep 13, every video ends with about 5 s of loop scene, then a 2.7 s end card ("Gus has learned nothing" plus "FOLLOW FOR MORE GUS"). That's about 8 s (20%+) after the punchline, which is where people swipe away.
- **Comments are near zero:** 11 across 26 videos (~0.03% of views). Several are spam or emoji.
  - The two real comments: a disagreement ("it's the other way around") and an open question ("What was he dreaming about-").
- **Similar animated channels with high comment rates** (pio the platypus 0.06–0.10%, Memeitsu 0.08%, NTreze 0.04%) get comments from:
  1. **A line spoken to the viewer** that begs an answer ("Do you feel better?" → top replies quote it and answer it, 9K likes).
  2. **A quotable line** viewers repeat back.
  3. **Picking a side.**
- **Outlier lengths** cluster at 11–20 s and 32–64 s.

**Changes in test A (re-cut of Ep 26):**
- The 5 s loop scene, the "Gus has learned nothing" line and the end card are cut.
- Right after the punchline, Gus turns to the camera: "Be honest. You'd do the same." Stickers: "WOULD YOU? 👇", "TEAM GUS" and "TEAM PIP".
- No fade to black, so the Short replays straight into frame 1, Pip offering cake.
- 36.2 s → 30.0 s.

**Suggested pinned comment:** "Team Gus or Team Pip? 🍰"

## Posting rules (from Dec 29)

- **Title:** a question, with no hashtags in it (for example: "Would you let Gus cut the cake? 🍰").
- **Description:** a one-line recap, the comment question with 👇, a tag-a-friend line, "New Gus & Pip every day at 5 PM ET", then exactly **#funny #animation #relatable**. No topic tags.
- **Pinned comment:** the channel answers its own question first ("Mine's fries 🍟 … What's yours? 👇"). It has to be pinned by hand in Studio.
- **Ending:** the narrator asks an open-ended question everyone can answer in 2 s, plus "Let's see who agrees." No end card; the video loops straight to frame 1.

## Stats review (Dec 30): what's wrong and the format fixes

- **Views are stuck at YouTube's test batch.** 19 of 25 regular videos ended at 1.0–1.5K views, and month 1 has no upward trend (median 1,336 for the first 10 videos, 1,297 for the last 10). YouTube shows each Short to roughly 1K people, and most don't swipe-stop and watch long enough for it to push further. Length doesn't explain it: 33–37 s and 55–69 s videos both have a median of about 1.3K.
- **Like rate is falling:** 1.13% for the first 10 videos, 0.90% for the last 10.
- **Comments were nearly zero** until the test B comment question (8 in 3 h).
- **What breaks out:** Ep 5 "On my way" (14K), Ep 19 Gus eats Pip's fries (7.1K), the diet (3.2K), the milk run (2.1K), and Ep 26 the cake (1.85K). They are everyday "says vs. does" moments, and most involve food or Gus taking Pip's share. The holiday one-offs (gifts, wrapping, pacing, gym) all stalled at 1.0–1.4K.

**Format fixes (all new episodes):**
1. **Cold-open hook (0–1.2 s):** frame 1 is the most absurd image of the payoff (Gus in the trash, the empty plate, Gus asleep at 9:47), with a short sticker that raises a question ("HOW DID WE GET HERE?" or the claim, e.g. "HE SAID HALF EACH"). Then cut to the start. The first spoken word lands by 0.3 s. No slow establishing shot.
2. **Tighter: 22–28 s target, 30 s max.** Cut warm-up lines. The escalation counter jumps (bite 1, bite 5, 10 bites later) instead of showing every step. A higher share watched is what gets a Short past the test batch.
3. **Topics:** at least 2 of every 3 episodes are food or Gus taking Pip's share. Everyday situations over holidays and seasonal ones.
4. **Pip's reaction gets a beat** (a 0.5 s hold on her face before the punchline). The relatable "that's my friend" moment is what people like and tag.
5. **Art style (owner feedback, Dec 30):** clear, not realistic. Gus and Pip keep their simple original faces (no irises, gloss or shading; rig.js `DETAIL_FACE` stays off). Props and rooms use flat colors with bold outlines and enough simple features to be recognizable at a glance (a cake has layers, frosting and a cherry; an eaten plate has smears, crumbs and a fork). No gradients, textures or busy patterns.
6. Keep test B: readable props, slight zooms, narrator comment question at the end, no end card, loop.

## Ep 28 v2 (Dec 30): first episode in the full new format
`ep28n/`: a re-cut of "On my way", 30.6 s (was 34.9 s), and it replaced the old file in the Dec 30 5 PM slot (`gus/ep28-on-my-way-v2.mp4`).
- Cold open: Pip at the door with Gus in one sock, plus "HE SAID 'ON MY WAY'" and "ONE SOCK. STILL HOME."
- Narrator pauses compressed to 0.2 s, with a 0.4 s hold on Pip's face before "Traffic was crazy."
- Flat, readable art; slight zooms; ends on the narrator question "What's the worst excuse you've heard for being late? Comment below. Let's see who tops it."
- No "next day" repeat and no end card.

## Ep 31 "One sip" (Jan 2): first episode made from scratch in the new format
`ep31/`, 22.3 s. Pip: "Don't touch my milkshake." Gus: "I would never." Sip 1 ("checking if it's cold"), sip 5, sip 12; it "evaporated."
- Cold open on the empty glass, plus "HE SAID 'I WOULD NEVER'" and "IT'S EMPTY."
- New prop: `shake(x, y, s, level, rot)`, a flat milkshake glass with a level from 0 to 1, whipped cream and a cherry when full, and a striped straw.
- Title: "Would you trust Gus with your milkshake? 🥤". Pinned comment: "Mine's fries again 🍟 What's yours? 👇"

## Ep 32 "Not my own" (Jan 3)
`ep32/`, 22.9 s. Pip: "Want your own bowl?" Gus: "No, I'm good." Handful 1, handful 7 (both hands), then he's holding the bowl. Pip reaches in: empty. Punchline: "I didn't want my OWN."
- New prop: `popcorn(x, y, s, level)`, a red-and-white striped bowl with puffs that disappear as the level drops.
- Pinned comment: "Mine's my friend's fries. Every time 🍟 What's yours? 👇"

## Ep 33 "I'm narrating" (Jan 4)
`ep33/`, 25.2 s. This is the non-food slot (Ep 31 and 32 were food). Pip: "Movie's starting. No talking." Gus: "I won't say a word." Minute 1, minute 5, then minute 20: he's explaining the ending he hasn't seen. Punchline: "I'm not talking. I'm narrating."
- New helper: `movieLight(t)`, a dimmed room with a flickering blue TV glow from the viewer's side. Gus's speech bubbles (`bubble(..., true)`) sit above his head, at y 430–600 under the cam.
- Pinned comment: "People who check their phone every 2 minutes 📱 What's yours? 👇"

## Stats log

- **Dec 19:**

  | Episode | Views |
  |---|---|
  | Ep 5 | 14,220 |
  | Ep 9 | 3,247 |
  | Ep 13 | 2,120 |
  | Ep 11 | 1,718 |
  | Ep 14 | 1,126 |
  | Ep 15 | 1,012 |

  Most others got about 1.0–1.3K.
- **Dec 19, 1:41 PM:** Ep 16 (posted at 9 PM, not 5 PM) got 1,100 views in 17 hours, normal for the channel. Food and self-control topics are still the leaders: Ep 9 diet has 3,247 and Ep 13 milk has 2,121. Likes run 0.6–1.2%, with almost no comments. So Ep 19 (food) and Ep 20 (resolutions) go after those topics. Captions now ask viewers to tag someone, to get comments going.
- **Dec 20, 1:41 PM:** Ep 17 Tutorial got 956 views in 21 hours, and Ep 16 Alarm is at 1,149. These episodes still land about 1K, so the topic decides views more than the polish does. Next test: timely holiday hooks (Ep 21 posts Dec 23). If those also land about 1K, try a stronger first-second visual in place of the yellow "HE SAYS" sticker.

- **Dec 21, 1:41 PM:** Ep 18 One Thing has 1,049 views and Ep 17 Tutorial has 1,074. Ep 18 got 14 likes, the best like rate of the recent episodes. Everything is still about 1K. Ep 22 tests a cold open that shows the end result in frame one. Compare Ep 22's views against Eps 16–21 when its numbers come in.

- **Dec 22, 9 AM:** Ep 19 Not Hungry has **5,017 views and 96 likes in 11 hours**, the second breakout after Ep 5. See "Breakout #2" above. Eps 23–24 follow its template.

- **Dec 22, 1:41 PM:** Ep 19 has 5,787 views and 99 likes (about 21 hours). Its growth has slowed (it was 5,017 at 11 hours), so this was one strong test-push wave, like Ep 5. Eps 17–18 are flat at about 1.08K. Queue is full through Dec 26; nothing needed today.

- **Dec 23, 1:41 PM:** Ep 19 has climbed to 7,068 views (103 likes) and is still growing slowly. Ep 20 New Me has 1,348 views in 21 hours, a bit above the 1.1K baseline, and 1 comment. Queue is full through Dec 26; nothing needed today.

- **Dec 24, 1:41 PM:** Ep 19 is at 7,095 views and has plateaued. Ep 21 Gifts Early got 1,251 views in 21 hours and Ep 20 Gym has 1,420, so holiday hooks didn't move past the baseline; only the food template did. Made Ep 25 (food) for Dec 27. The food tests (Ep 23 on Dec 25, Ep 24 on Dec 26, Ep 25 on Dec 27) will show whether Ep 19 was the format or a lucky wave.
- **Dec 25, 1:41 PM:** Ep 22 Wrapping (the cold-open test) has 1,275 views and 3 comments in 21 hours. That matches the baseline, so the cold open didn't add views but did get more comments. Ep 21 has 1,348 and Ep 19 is flat at 7,097. Made Ep 26 (food: splitting a cake) for Dec 28, which makes four food episodes in a row (Dec 25–28) to test the Ep 19 format.
- **Dec 26, 1:41 PM:** Ep 23 Pacing Myself (food, posted on Christmas Day) got only 956 views in 21 hours, the lowest in a week. That's likely the holiday, since Ep 22 Wrapping reached 1,282 and Ep 21 1,368. Ep 24, 25 and 26 (all food) post Dec 26–28 and are the real test. Made Ep 27 Five Minutes for Dec 29: the Ep 19 shape (Gus vs. Pip plus a counter) without food, to tell whether the food or the shape is what works.
- **Dec 27, 1:41 PM:** Ep 24 Just a Bite (food) got 1,163 views and 14 likes in 21 hours. That's the baseline, though the like rate (1.2%) is the best since Ep 19. Ep 23 has 997. So far food alone doesn't repeat Ep 19's result; Ep 25 and 26 post Dec 27–28. Made Ep 28 On My Way (no food, Ep 19 shape) for Dec 30. If the food episodes keep landing around 1.1K, the next lever to test is the hook, not the topic: an opening frame that shows Gus caught in the act.
- **Dec 28, 1:41 PM:** Ep 25 Won't Touch Them (food) got 1,175 views and 11 likes in 21 hours, and Ep 24 is at 1,217. Three food episodes in a row all landed at about 1.0–1.2K, so food isn't what made Ep 19 a breakout; it was probably a lucky push from the algorithm on a strong hook. Food episodes do get slightly better like rates. Made Ep 29 Midnight (timed for New Year's Eve) for Dec 31. Next test: a stronger opening hook frame (for example Gus caught mid-act with the punchline sticker in the first second) and a 2nd shorter cut (~20 s) of a winner.
- **Dec 29, 1:41 PM:** Ep 26 Half Each (food, Gus vs. Pip) got **1,727 views and 18 likes in 21 hours**, the best since Ep 19. Ep 25 has 1,267 and Ep 24 1,232. The best two (Ep 19 and 26) both have Gus *taking Pip's share* while claiming to be fair, so the formula may be "Gus wrongs Pip with a straight face" more than food alone. Made Ep 30 for Jan 1 with the hook-frame test (payoff image in frame 1). Next idea in that vein: "I'll hold your phone" / "I'll save you a seat" / "I'll guard your drink".
- **Dec 29, 9:07 PM (test B, 3 h):** "Would you let Gus cut the cake?" got **933 views, 9 likes and 8 comments** in 3 h. The same-day regular post (old format) had 726 views and 0 comments at 4 h, and the whole channel had 11 comments across 26 videos before this. The comments answer the question directly ("Spaghetti", "Fries and nuggets and tenders"). The spoken comment question works.

## Next episode ideas

- Food (Ep 19 template): "I'll split dessert with you" (eats Pip's half), "I'm only getting a salad" (orders three sides), "I'll cook tonight" (orders delivery)

- Gus hears his own voice on a recording
- **Dec 30:** test B ("Would you let Gus cut the cake?") has 1,370 views, 1.2% like rate and 8 comments at 20 h. The same-day Ep 27 (old format) has 824 views and 0 comments. Ep 26 (the original cake video) has 1,855 at 45 h. Too early to say whether test B gets past the 1.0–1.5K ceiling.
- **Dec 31:** Ep 28 v2 ("on the way", the first full new-format re-cut): 915 views, 1.0% like rate, **0 comments** at 21 h. Test B: 1,399 views at 44 h, still 8 comments, so it's holding at the ceiling and hasn't broken out. Ep 27 (old format): 968 at 45 h. The new formats aren't past 1.5K yet. Comments didn't carry over from test B to Ep 28 v2, so the pinned comment may be what gets the first commenters going. Ep 28 v2 had no pinned comment.
- **Jan 1:** Dec 31 "Can you actually stay up till midnight?" (old video, new title): 1,054 views, 0.8% like rate, 0 comments at 21 h. Ep 28 v2 (new format): 1,014 at 45 h, 0 comments. Test B: 1,404 at 68 h, 8 comments. Everything is still in the 1.0–1.5K band. Of the new-format videos, only test B had a pinned comment right away and got comments, so pinning looks important.
