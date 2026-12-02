# Skyward Lanterns — Devpost & itch.io Copy-Paste Submission Sheet

Everything below is ready to copy and paste directly into the **itch.io** HTML5 upload form and the **Devpost** submission form. All details match the implemented game (`index.html`, `styles.css`, `game.js`, and `skyward-lanterns-itch.zip`).

---

## Part 1: itch.io HTML5 Upload (*Uplifting Game Jam*)

- **Title:**
  ```text
  Skyward Lanterns
  ```
- **URL slug:**
  ```text
  skyward-lanterns
  ```
- **Short tagline:**
  ```text
  Guide a warm paper lantern from midnight indigo to golden sunrise in a daily seeded arcade ascent.
  ```
- **Kind of project:** `HTML`
- **Zip file to upload:** `skyward-lanterns-itch.zip` *(contains `index.html`, `styles.css`, `game.js` at archive root; check **"This file will be played in the browser"**)*
- **Viewport dimensions:**
  - **Width:** `480`
  - **Height:** `760`
- **Mobile friendly:** `Yes`
- **Frame options:** `Enable fullscreen button` *(optional: also check "Automatically start on page load" for zero-click entry)*
- **Genre:** `Arcade`
- **Tags:**
  ```text
  uplifting, cozy, daily-challenge, arcade, html5, canvas, procedural-audio, endless, relaxing, pixel-free
  ```
  *(Note: itch.io caps tags at 10; pick the first 10 or swap `pixel-free` for `browser` / `one-button`.)*

### Full Description (itch.io)

```markdown
**Carry warmth through the night sky until golden dawn.**

**Skyward Lanterns** is an instant-play twilight arcade game where you guide a glowing paper lantern upward from midnight indigo into golden sunrise. Collect drifting embers to build your combo, ignite unlit lanterns so they soar beside you and brighten the sky, and dodge cold raindrops and swirling storm gusts.

### Two Ways to Fly
- **☀ Daily Ascent (Seeded Challenge):** Everyone plays the exact same `YYYY-MM-DD` sky layout powered by a deterministic FNV-1a + Mulberry32 PRNG. Climb **1,200m** to reach **100% Golden Sunrise**, build your daily streak, and click **Copy Daily Result** to share a spoiler-free emoji scorecard (`🌑🌒🌓🌔🌆🌇🌅✨`).
- **✨ Endless Sky (Arcade Mode):** Climb past the dawn as winds and storm gusts grow bolder, chasing a new personal high score.

### Uplifting Features
- **5-Stage Dynamic Sky:** Watch the sky shift smoothly from Midnight Indigo → Deep Twilight Violet → Lavender Dusk → Peach Dawn → Golden Sunrise.
- **Kindling Companions:** Every unlit lantern you ignite rises into the sky with you and flashes warm light across the horizon. Every **4 lanterns lit** gently restores **1 lost Flame Petal** (up to 3 max).
- **Procedural Web Audio Chimes:** Ascending pentatonic chimes (`C5–E6`), warm ignition chords, soft updraft breezes, and a sunrise fanfare—synthesized live with zero external audio files.
```

### Controls (itch.io)

```text
- Move: Arrow Keys / WASD, Mouse cursor steering, or Touch drag
- Updraft Boost: Hold Spacebar / Shift, Click & Hold on canvas, or hold the ▲ Updraft touch button
- Pause / Resume: P or Esc (or top-right ⏸ button)
- Mute / Unmute Audio: M (or 🔊 button)
```

---

## Part 2: Devpost Submission (*Reddit's Game of the Day Hackathon* — $35,000, Deadline Dec 8, 2026)

- **Project Name:**
  ```text
  Skyward Lanterns
  ```
- **Elevator Pitch (53 / 60 characters max):**
  ```text
  Daily seeded lantern ascent from midnight to sunrise.
  ```
- **Built With tags:**
  ```text
  html5, canvas, javascript, css3, web-audio-api, localstorage
  ```

### Inspiration
```text
We wanted to create an instant-play browser game worthy of a daily Reddit community thread—something players can finish in two minutes, compare fairly on the same day, and genuinely feel good playing. Instead of harsh arcade punishment or cluttered menus, Skyward Lanterns turns every run into a quiet ascent from midnight indigo into golden sunrise, where lighting other drifting lanterns literally warms the sky around you.
```

### What it does
```text
Skyward Lanterns offers two modes inside a responsive 480×760 HTML5 Canvas frame:

1. Daily Ascent (Seeded "Game of the Day" Mode): Uses the player's local YYYY-MM-DD date hashed with FNV-1a and seeded into a Mulberry32 PRNG so every player faces the exact same spark arcs, unlit lanterns, rain, and storm gusts on any given day. Climbing 1,200m reaches 100% Golden Sunrise, awards a Flame Petal completion bonus (+250 pts per remaining petal), tracks daily streaks in localStorage, and generates a one-click Copy Daily Result emoji scorecard (🌑🌒🌓🌔🌆🌇🌅✨) made for Reddit comments.

2. Endless Sky (Arcade Mode): Scales wind speed, rain density, and storm gust frequency past the dawn for high-score chasers.

During flight, players steer via keyboard, mouse, or touch and hold Updraft Boost (draining and recharging a Breeze meter) to weave through hazards, chain warm-spark combos up to x12, and ignite unlit lanterns—restoring 1 lost Flame Petal every 4 ignitions.
```

### How we built it
```text
- Zero-Dependency Web Stack: Built entirely with semantic HTML5, CSS3 glassmorphism overlays, and vanilla ES6+ JavaScript (index.html, styles.css, game.js) so it boots instantaneously in any browser or iframe.
- Deterministic Daily Engine: Implemented FNV-1a string hashing and a Mulberry32 PRNG keyed on skyward-lanterns:YYYY-MM-DD with altitude-based wave spacing (nextSpawnAlt) so frame-rate variations never desync the daily wave sequence.
- Custom 2D Canvas Renderer: Crisp devicePixelRatio scaling (capped at 2x) over a fixed 480×760 logical coordinate space, interpolating RGB sky gradients across 5 stages alongside twinkling stars, a fading crescent moon, drifting horizon clouds, rising sun halos, and lantern sway/tassel physics.
- Procedural Web Audio Synthesizer: Built a lightweight SoundEngine using Web Audio API oscillators, gain envelopes, and bandpass-filtered white noise to generate pentatonic combo chimes (C5–E6), 3-note lantern ignition chords, breeze gusts, impact thuds, and a 5-note sunrise fanfare without external audio files.
```

### Challenges we ran into
```text
- Keeping Daily Challenges Fair Across Frame Rates & Controls: Tying wave spawns to elapsed wall-clock time would cause players who boost with Updraft (or run at different refresh rates) to see misaligned waves. Anchoring deterministic RNG consumption to altitude milestones (nextSpawnAlt) solved this cleanly.
- Readable Contrast Across 5 Shifting Sky Palettes: Hazards and bright sparks needed to stay immediately legible against both dark midnight indigo and bright golden sunrise. We tuned cold blue raindrops, dark indigo-violet storm gusts with bright wind rims, and soft radial ember halos so visibility holds at every altitude.
- Seamless Cross-Device Controls: Supporting keyboard, mouse-follow + click-hold boost, and mobile touch drag + dedicated ▲ Updraft button without conflicting pointer states required clean mode switching and browser-gesture prevention (touch-action: none).
```

### Accomplishments that we're proud of
```text
- A complete, polished, zero-dependency daily browser game packaged into a tiny ~17 KB zip bundle (skyward-lanterns-itch.zip) that loads instantly on desktop and mobile.
- A cohesive audio-visual loop where every spark and ignited lantern reinforces the emotional arc from night to dawn through rising pentatonic chimes and warm sky flashes.
- A spoiler-free emoji scorecard and local streak tracker designed specifically for sharing in Reddit's Game of the Day threads.
```

### What we learned
```text
- Deterministic altitude-indexed wave spawning is much cleaner and fairer for seeded arcade runners than time-based spawning.
- Web Audio API synthesis (sine + triangle harmonics and filtered noise buffers) delivers expressive, responsive game feel with zero asset-loading latency.
- Designing around small, forgiving recovery loops (like restoring a Flame Petal every 4 lanterns lit) creates tension without frustration.
```

### What's next
```text
- Optional anonymous daily leaderboard backend so players can compare their Daily Ascent scores alongside the emoji scorecard.
- Seasonal sky themes (e.g., Lantern Festival, Aurora Borealis, Cherry Blossom Dawn) and unlockable lantern silhouettes.
- Accessibility toggles such as reduced screen-shake and high-contrast hazard outlines.
```

### Try it out / Video Demo Checklist (Before Submitting on Devpost)

- [ ] **Live Playable URL ("Try it out"):** Publish `index.html`, `styles.css`, and `game.js` to **GitHub Pages** (or link your published **itch.io** page) and verify it loads and plays cleanly in an incognito window.
- [ ] **Public GitHub Repo URL:** Confirm `README.md`, `index.html`, `styles.css`, and `game.js` are committed and public.
- [ ] **Demo Video (1–2 min, YouTube/Vimeo):** Record a crisp vertical/centered capture showing:
  1. Title screen (`Daily Ascent` vs `Endless Sky`)
  2. Launching **Daily Ascent** with sound on (hearing the ascending pentatonic chimes)
  3. Igniting unlit lanterns + using **Updraft Boost** as the sky shifts from Midnight Indigo to Peach Dawn / Golden Sunrise
  4. Reaching **100% Sunrise** and clicking **📋 Copy Daily Result**
- [ ] **Screenshots / Cover Image:** Capture 3–4 screenshots (Title screen, Mid-ascent purple/peach sky lighting a lantern, Golden Sunrise victory + Emoji Scorecard).
- [ ] **Final Deadline Check:** Submit on Devpost before **December 8, 2026**!
