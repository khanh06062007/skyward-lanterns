# 🏮 Skyward Lanterns

**Skyward Lanterns** is a zero-dependency HTML5 Canvas twilight arcade game where you guide a glowing paper lantern from midnight indigo into golden sunrise. Catch drifting embers, ignite unlit lanterns so they ascend beside you, dodge cold rain and storm gusts, and share a spoiler-free daily emoji scorecard.

Built for **Reddit's Game of the Day Hackathon** (Devpost) and the **itch.io Uplifting Game Jam**.

---

## ✨ Features

- **☀ Daily Ascent (`YYYY-MM-DD` Seeded Mode):**
  - Uses a deterministic FNV-1a string hash (`skyward-lanterns:YYYY-MM-DD`) paired with a Mulberry32 PRNG so every player gets the exact same wave layout on any given day.
  - Climb `1,200m` to reach **100% Golden Sunrise**, earn a Sunrise Petal Bonus (`+250` pts per remaining Flame Petal), and build your daily streak in `localStorage`.
- **✨ Endless Sky Mode:**
  - Climb past the dawn with progressive speed, wind, and hazard scaling, plus persistent personal high-score tracking.
- **📋 Shareable Emoji Scorecard:**
  - One-click **Copy Daily Result** button copies a compact, spoiler-free progress card to your clipboard:
    ```text
    🏮 Skyward Lanterns — 2026-12-01
    🌅 Sunrise Reached! (100%)
    🌑🌒🌓🌔🌆🌇🌅✨
    Score: 14,820 | Lit: 9 🏮 | Max Combo: x12
    Streak: 1 🔥
    ```
- **🎨 5-Stage Dynamic Sky Gradient:**
  - Smoothly interpolates across **Midnight Indigo → Deep Twilight Violet → Lavender Dusk → Peach Dawn → Golden Sunrise**, complete with twinkling stars, a fading crescent moon, soft drifting clouds, and a rising sun halo.
- **🎵 Procedural Web Audio API Chimes:**
  - Zero external audio files. Synthesizes ascending pentatonic chimes (`C5–E6`) mapped to your combo chain (up to `x12`), 3-note lantern-ignition chords, bandpass-filtered noise updraft breezes, soft impact thuds, and a 5-note sunrise fanfare.
- **💛 Uplifting Gameplay Loop:**
  - Passing near unlit lanterns ignites them in a warm sky-flashing burst, sends companion lanterns soaring upward with you, and restores `1` lost Flame Petal (up to `3` max) every `4` lanterns lit.

---

## 🎮 Controls

| Action | Keyboard | Mouse | Touch |
| :--- | :--- | :--- | :--- |
| **Steer Lantern** | `Arrow Keys` or `WASD` | Move cursor over canvas | Drag finger on canvas |
| **Updraft Boost** | Hold `Spacebar` or `Shift` | Click & hold on canvas | Hold **`▲ Updraft`** button |
| **Pause / Resume** | `P` or `Esc` (or `⏸` button) | Click `⏸` button | Tap `⏸` button |
| **Mute / Unmute** | `M` (or `🔊` button) | Click `🔊` button | Tap `🔊` button |

---

## 🚀 Run Locally

No build tools, package managers, or external servers are required—the game is pure `index.html`, `styles.css`, and `game.js`.

1. Clone or download this folder.
2. Open `index.html` directly in any modern browser, **or** serve it locally for clean clipboard/storage behavior:
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`.

---

## 🌐 Publish to GitHub Pages (3 Quick Steps for Devpost)

Deploy a live playable URL in under 2 minutes for the Devpost **Try it out** link:

1. **Push the web files:** Create a GitHub repository and push `index.html`, `styles.css`, and `game.js` to the root of your `main` branch.
2. **Enable GitHub Pages:** Open your repository on GitHub → **Settings** → **Pages** → under **Build and deployment**, set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
3. **Copy your live URL:** Wait ~1–2 minutes for the Pages workflow to finish, then copy your `https://<your-username>.github.io/<your-repo>/` link into Devpost's **Try it out** field.
