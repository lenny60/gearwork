---
inclusion: fileMatch
fileMatchPattern: ["src/ui/**", "src/styles.css", "index.html"]
---

# Design system: "raised from the wreck"

## Palette (CSS custom properties in `src/styles.css`)
- `--abyss` #070d12 background, `--deep` #0e1a22 panels, `--kelp` #16303a borders
- `--bronze` #c08a3e primary gear fill, `--bronze-hi` #e7b866 highlights
- `--verdigris` #4fb3a1 accents, links, active states
- `--ghost` #cfe9ff at 55% opacity, used ONLY for the ghost pointer and "ideal" values
- `--blood` #d9534f errors and drift warnings
- Text `--bone` #e8e1d3, muted `--fog` #8fa3ad

## Rules
- Contrast: body text must meet WCAG AA against `--deep`.
- Every interactive control is reachable by keyboard and has a visible focus ring in `--verdigris`.
- Respect `prefers-reduced-motion`: no auto-spin, no ambient bubbles.
- Type: serif display (`Georgia`, `"Times New Roman"`) for headings, system UI for controls, monospace for numbers and ratios.
- Gears are drawn with real involute teeth; never fake gears with dashed circles.
- Spooky elements must carry meaning: ghost pointer = ideal motion, haunting glow on the drift meter = error growing.
