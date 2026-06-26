# 🦕 Chrome Dino Game — HTML/CSS/JS Recreation

A pixel-perfect, feature-rich recreation of the famous **Chrome Offline Dinosaur Game**, built entirely with **HTML, CSS, and Vanilla JavaScript** — no libraries, no frameworks, no build tools.

---

## 🚀 How to Run

Just open `index.html` in any modern browser. No server required.

```
Double-click index.html
or
drag it into Chrome / Firefox / Edge
```

---

## 🎮 Controls

| Action          | Desktop            | Mobile       |
|-----------------|--------------------|--------------|
| Jump            | `Space` / `↑`      | Tap screen   |
| Duck            | `↓` (hold)         | Swipe down   |
| Restart         | `R` / `Space`      | Tap screen   |
| Pause / Resume  | `P` / `Esc`        | —            |
| Mute / Unmute   | `M`                | 🔊 button    |
| Fullscreen      | —                  | ⛶ button    |
| Toggle Stats    | `S`                | —            |
| Toggle Achievements | `A`            | —            |

---

## ✨ Features

### Core Gameplay
- ✅ Single-jump physics (no double jump)
- ✅ Ducking with lower hitbox & faster fall
- ✅ Small cactus, large cactus, cactus groups
- ✅ Flying birds (pterodactyls) after 400 points
- ✅ Infinitely scrolling ground
- ✅ Accurate hitbox collision (with shrink for fairness)

### Visuals
- ✅ CSS pixel-art dinosaur (animated)
- ✅ 2-frame run animation @ 8 FPS
- ✅ Duck animation with squished sprite
- ✅ Day / Night cycle every 700 points
- ✅ Stars with twinkle animation (night only)
- ✅ Moon crossing the sky (night only)
- ✅ Clouds at random heights
- ✅ Dust particles while running & landing
- ✅ Pixel explosion particles on game over
- ✅ Screen shake on collision
- ✅ Score flash every 100 points

### Audio (Web Audio API)
- ✅ Jump sound
- ✅ Score milestone sound
- ✅ Collision + game over sounds
- ✅ Achievement jingle
- ✅ Mute toggle (persisted)

### Scoring & Progression
- ✅ Score displayed top-right (5–6 digits)
- ✅ High score saved to `localStorage`
- ✅ Speed increases from 5 → 18 px/frame
- ✅ 4 difficulty tiers (Easy / Normal / Hard / Extreme)
- ✅ Near-miss bonus points
- ✅ Combo display

### Achievements (8 total, saved to localStorage)
| Achievement | Condition |
|---|---|
| 🦘 First Jump | Jump once |
| 💯 100 Points | Score 100 |
| ⭐ 500 Points | Score 500 |
| 🏆 1000 Points | Score 1000 |
| 🌙 Night Survivor | Score 50+ at night |
| 🐦 Bird Dodger | Score 600+ (after birds appear) |
| 🏃 Marathon Runner | Score 5000+ |
| ✨ Perfect 10 Jumps | Jump 10 times |

### UI & UX
- ✅ Loading screen with pixel animation & progress bar
- ✅ Countdown (3-2-1-GO!) before game starts
- ✅ Pause / resume
- ✅ Game over screen with score & best
- ✅ Live stats panel (S key): FPS, speed, difficulty, jumps, games, best
- ✅ Achievements panel (A key)
- ✅ Achievement toast notifications
- ✅ Fullscreen support
- ✅ Fully responsive (desktop → mobile)

---

## 🏗️ Architecture

```
index.html    ← semantic HTML, ARIA labels, no inline styles
style.css     ← CSS variables, pixel-art sprites, animations
script.js     ← 34 sections, no global pollution
```

### JavaScript Sections

| # | Section |
|---|---------|
| 1 | Constants & Configuration |
| 2 | Game State |
| 3 | DOM References |
| 4 | Audio Engine (Web Audio API) |
| 5 | Storage (localStorage) |
| 6 | Achievements |
| 7 | Dino Sprite Builder |
| 8 | Physics (jump, gravity, duck) |
| 9 | Ground Scrolling |
| 10 | Clouds |
| 11 | Stars & Moon |
| 12 | Day/Night Cycle |
| 13 | Obstacle Spawning |
| 14 | Birds |
| 15 | Collision Detection |
| 16 | Score & Speed |
| 17 | Run Animation |
| 18 | Dust Particles |
| 19 | Explosion Particles |
| 20 | Screen Shake |
| 21 | Game Over |
| 22 | Restart |
| 23 | Pause |
| 24 | Mute |
| 25 | Fullscreen |
| 26 | Countdown |
| 27 | Start Game |
| 28 | Main Game Loop (`requestAnimationFrame`) |
| 29 | Input Handling (keyboard + touch) |
| 30 | Button Handlers |
| 31 | Init |
| 32 | Loading Screen |
| 33 | Entry Point |
| 34 | Debug helpers |

---

## 🎨 CSS Design

```css
/* Key variables */
--background       /* page/game background */
--ground           /* ground color */
--text             /* UI text */
--obstacle         /* cactus & bird color */
--dino-color       /* dino fill */
--shadow           /* drop shadows */
--speed            /* CSS transition speed */
```

All colors transition smoothly between day and night via CSS transitions.

---

## 📱 Responsive

| Viewport | Behavior |
|---|---|
| > 920px | Full 900×250 game |
| 540–920px | Scales to 96vw × 200px |
| < 540px | Compact 160px height, hidden stats |

---

## 🔧 Debug Console

Open the browser console and use:

```js
__dinoGame.state        // full game state
__dinoGame.jump()       // force a jump
__dinoGame.togglePause()
__dinoGame.gameOver()   // trigger game over
__dinoGame.CONFIG       // all configuration values
```

---

## 📦 File Structure

```
Dino Game/
├── index.html    ← game shell + all DOM
├── style.css     ← all visual styling (~700 lines)
├── script.js     ← full game engine (~700 lines)
└── README.md     ← this file
```

No build step. No npm. No dependencies. Just open and play. 🦕
