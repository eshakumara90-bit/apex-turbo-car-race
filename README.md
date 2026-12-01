# APEX TURBO 3D — Arcade Highway Car Race

A responsive 3D WebGL highway car racing game built with Three.js, HTML5, CSS3, and vanilla JavaScript.

**Play Live:** https://eshakumara90-bit.github.io/apex-turbo-car-race/

## Features

- **3D WebGL Engine (Three.js):** Chase camera with dynamic FOV nitro boost, 3D vehicles, scrolling highway, streetlights, trees, and 3D rain particles.
- **3 Playable Cars:**
  - **Viper GT** — Balanced speed, handling, and 3 armor
  - **Phantom X** — Highest top speed and handling, 2 armor
  - **Titan RS** — Heavy build with 4 armor
- **3 Difficulty Modes:**
  - **Easy** — Slower traffic, single-car waves, +1 bonus armor (`0.85x` score)
  - **Normal** — Balanced arcade traffic (`1.0x` score)
  - **Hard** — Faster, denser multi-lane waves and more lane-switching (`1.5x` score)
- **3 Track & Weather Themes:**
  - **Neon Night** — High-contrast night highway
  - **Sunset** — Warm dusk palette
  - **Rain Storm** — Animated rain, reduced wet-road grip, and `+10%` score bonus
- **Power-Ups & Pickups:**
  - **Coins (`$`)** — Bonus points multiplied by your active combo
  - **Nitro (`N`)** — Refills `+35%` boost
  - **Shield** — Absorbs one collision
  - **Repair (`+`)** — Restores `+1` armor when damaged
  - **Coin Magnet (`M`)** — Pulls nearby coins toward your car for 7 seconds
- **Near-Miss Combos & Milestones:** Weave past traffic at close range to build up to a `x5` combo multiplier and earn `+250` bonus points every `1.0 km`.
- **Synthesized Web Audio:** Engine hum, nitro boost, pickups, near-misses, and crash effects generated in-browser with zero external audio files.
- **Top 5 Local Leaderboard:** Saves your best runs (car, difficulty, and score) in `localStorage`.

## Controls

| Action | Keyboard | Touch / Mouse |
| :--- | :--- | :--- |
| Steer Left / Right | `←` / `→` or `A` / `D` | Hold left/right half of the road, or use on-screen `◀` / `▶` |
| Accelerate / Brake | `↑` / `↓` or `W` / `S` | `GAS` / `BRAKE` on-screen buttons (or Auto-Accelerate) |
| Nitro Boost | `Space` or `Shift` | `NITRO` on-screen button |
| Pause / Resume | `P` or `Esc` | `⏸` HUD button |
| Mute / Unmute | `M` | `🔊` HUD button |
| On-Screen Controls | — | `🎮` HUD button or start screen toggle |

## Project Structure

```text
.
├── index.html   # Game layout, HUD, menus, touch controls, and Three.js CDN
├── style.css    # Responsive dark-arcade UI styling
├── game.js      # Three.js 3D engine, traffic AI, pickups, and Web Audio
└── README.md    # Project documentation
```

## Run Locally

Because it uses pure static files, you can open `index.html` directly in a browser or serve the folder with any static HTTP server:

```bash
python -m http.server 4173
```

Then open `http://localhost:4173`.
