# Skyward Lanterns — Jam Submission Kit

Ready-to-paste submission copy for **Reddit's Game of the Day Hackathon (Devpost)** and the **itch.io Uplifting Game Jam**, plus HTML5 packaging instructions.

---

## 1. Title & Tagline

- **Title:** Skyward Lanterns
- **Tagline (Short):** Guide a warm paper lantern from midnight indigo to golden sunrise in a daily seeded arcade ascent.
- **One-Line Hook:** Catch sparks, ignite drifting unlit lanterns to brighten the dawn sky, dodge storm gusts, and share your daily emoji scorecard.

---

## 2. Inspiration

We wanted to build an instant-play browser game that feels both **energizingly replayable as a daily community challenge** and **genuinely uplifting to play**. Instead of harsh arcade failure states or cluttered menus, **Skyward Lanterns** turns every run into a quiet ascent from midnight indigo into golden sunrise—lighting other unlit lanterns along the way so the sky grows warmer with every point you score.

---

## 3. Gameplay & Controls

### Modes
1. **☀ Daily Ascent (Seeded "Game of the Day" Mode):**
   - Uses a deterministic FNV-1a + Mulberry32 PRNG seeded by the player's local `YYYY-MM-DD` date and altitude wave spacing, so every player experiences the exact same sky layout on any given day.
   - Climb `1,200m` to reach **100% Golden Sunrise**, earn a Flame Petal completion bonus, track your daily streak in `localStorage`, and click **Copy Daily Result** to share a Wordle/Reddit-style emoji scorecard.
2. **✨ Endless Sky (Arcade Mode):**
   - Progressive difficulty scaling with faster winds, denser rain/storm gusts, and high-score persistence.

### Controls
- **Move:** `Arrow Keys` / `WASD`, or smooth **Mouse / Touch** steering
- **Gentle Updraft Boost:** `Spacebar` / `Shift` / Hold left-click on canvas / `▲ Updraft` touch button
- **Pause:** `P` or `Esc`
- **Mute / Unmute Sound:** `M` or the top-right audio toggle

### Core Mechanics
- **Warm Sparks:** Collect drifting embers to build your combo multiplier (up to `x12`) and refill a touch of Breeze energy.
- **Ignite Unlit Lanterns:** Passing near muted twilight lanterns ignites them in a warm burst, sends them ascending alongside you, flashes light across the sky, and restores `1` lost Flame Petal every `4` lanterns lit.
- **Rain & Storm Gusts:** Avoid cold raindrops and swirling indigo storm gusts that knock out a Flame Petal and reset your combo.

---

## 4. How It's Built (Technical Overview)

- **Zero External Dependencies:** Pure HTML5 Canvas, CSS3, and vanilla ES6+ JavaScript (`index.html`, `styles.css`, `game.js`). Loads instantly offline or inside embedded iframes.
- **Custom 2D Canvas Art & Dynamic Sky:** Fixed `480×760` logical coordinate space scaled crisply via `devicePixelRatio` (capped at `2x`) for deterministic parity across desktop and mobile displays. Interpolates smoothly across five sky stages (Midnight Indigo → Deep Twilight Violet → Lavender Dusk → Peach Dawn → Golden Sunrise).
- **Procedural Web Audio API:** Synthesizes ascending pentatonic chimes (`C5–E6`) mapped to your combo chain, harmonic lantern-ignition chords, filtered noise updraft breezes, impact thuds, and a sunrise fanfare—with zero external audio assets.
- **Client-Side Persistence:** Saves daily records, daily streaks, Endless high score, and mute preference locally in `localStorage`.

---

## 5. Jam Theme Fit

### Reddit's Game of the Day Hackathon (Devpost)
- **Built for daily shared discussion:** Everyone gets the same deterministic `YYYY-MM-DD` ascent layout, fostering fair daily score comparisons in comment threads.
- **One-click Reddit-ready sharing:** The **Copy Daily Result** button copies a compact, spoiler-free emoji progress bar (`🌑🌒🌓🌔🌆🌇🌅✨`), score, lanterns lit, max combo, and streak directly to the clipboard.
- **Instant-play, zero-friction web build:** No downloads, no accounts, keyboard + mouse + touch support out of the box.

### itch.io Uplifting Game Jam
- **Visual & emotional arc:** Literally transforms darkness into dawn—every spark collected and lantern ignited warms the sky palette and chimes up a gentle pentatonic scale.
- **Forgiving, encouraging loop:** Lighting unlit lanterns sends companions soaring upward with you and rekindles lost Flame Petals every 4 ignitions, rewarding steady grace over frustration.

---

## 6. How to Package & Upload to itch.io (HTML5)

1. Verify that `02-game-dev/` contains **only** the game files needed for web distribution (`index.html`, `styles.css`, `game.js` — exclude `SUBMISSION.md` from the zip if you want a minimal bundle, though keeping only the three web files is cleanest).
2. Create a `.zip` archive whose **root** directly contains `index.html` (do **not** zip the outer `02-game-dev` folder inside another folder):
   - **PowerShell (from inside `02-game-dev`):**
     ```powershell
     Compress-Archive -Path index.html, styles.css, game.js -DestinationPath skyward-lanterns-html5.zip -Force
     ```
   - **macOS / Linux (from inside `02-game-dev`):**
     ```bash
     zip -r skyward-lanterns-html5.zip index.html styles.css game.js
     ```
3. On itch.io **Create New Project**:
   - **Kind of project:** `HTML`
   - Upload `skyward-lanterns-html5.zip` and check **"This file will be played in the browser"**.
   - **Viewport dimensions:** `480` × `760` (or enable **"Automatically start on page load"** and **"Mobile friendly"** + **"Fullscreen button"**).
   - Save and test in the itch.io draft view.
