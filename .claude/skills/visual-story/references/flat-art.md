# Drawing for the flat looks

For `sticker`, `sketch`, `pastel`, `comic` and `chalk`, a scene has `"art": "art/1.svg"` instead of `place`.
A PNG or JPG the user supplies also works. See `examples/last-coffee`.

- `viewBox="0 0 960 760"`. Fill it: small drawings look lost on a phone.
- Colour only with `var(--ink)`, `var(--paper)`, `var(--c1)` to `var(--c5)` and `var(--soft)`, so one drawing
  works in every look. `c5` is brown.
- Put `stroke="var(--ink)" stroke-width="7"` and round joins on the root. Give text `stroke="none"`.
- Text inside art: 44px or larger, and at most three words.
- Each thing that arrives separately is one `<g>`: `data-in` = `pop`, `rise`, `drop`, `left`, `right`, `fade`,
  `draw`; `data-at` = seconds into the scene; `data-loop` = `float`, `wiggle`, `pulse`, `spin`.
- `data-flat` stops the paper cut-out edge in `sticker`; use it for steam, arrows and lines.
- Put a `transform` on an inner `<g>`, because the outer one is animated.
- Build a face from two dots, a small curve and two cheeks. Simple shapes with one highlight look better than detail.
