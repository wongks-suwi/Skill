# The pop-up book look (`"style": "popup"`)

One book on one desk for the whole clip. The spine runs left to right: the ground page lies flat, the sky page stands
behind it. `examples/next-year` uses nearly everything below.

## Scenes and pages

- A scene with a `spread` turns to a new page: the old ground lifts and its back becomes the new sky, about 1.35 s.
  A scene without one stays on the same page, so give the characters the `place` they ended with.
- Scene 1 needs a `spread` and a `cover`: `{"title": ["ปีหน้า", "ของฉัน"], "sub": "", "color": "#8f2f3b", "open": 0.5}`.
  The closed book is the first frame; the cover starts to lift at `open`.
- `spread`: `sky` is `dawn`, `day`, `sunset`, `night`, `storm`, `blank` or a colour. `skyTo` and `skyAt` roll four slats over to
  a second sky. `ground` is `meadow`, `sea`, `sand`, `snow`, `town`, `night`, `blank` or a colour; `path` is `left` or
  `right`; `print` puts words on the ground.
- `view`: `cover`, `wide`, `mid`, `close`, `edge` (over the front of the book), `desk`. `lookx`, `looky`, `zoom` adjust it. The
  camera glides between scenes; there are no cuts.
- `lamp`: `{"at": "c2", "to": 1}` turns the real desk lamp up (0 to 1). It stays there.
- `pause`: seconds of quiet after the words, for a move that needs them. Works in every look.

## Pieces (`spread.pieces`, back to front)

The page is x -2.2 to 2.2 and z 0 (spine) to 4.6 (front edge). All take `x`, `z`, `size`, `turn`, `color`, `pop` (when it springs up) and
`"sketch": true` for an unfinished pencil version.

| | |
|---|---|
| `hills` (`w`, `h`, `bumps`, `phase`), `mountain`, `tree`, `bush`, `flowers`, `sign` (`text`) | scenery |
| `sun` | on a stick: up at `rise`, down at `set`, height `y` |
| `cloud`, `moon`, `stars` | come down on strings at `at`, stop at `y` |
| `waves` | three sliding strips, `gap` apart |
| `house` | the door swings at `open` |
| `crumple` | a grumpy paper ball: opens out at `unfold`, becomes a plane at `fold`, leaves at `fly` for `for` seconds to `to` [x, y, z]. `turn` is the plane's heading: -78 flies right, 125 waits facing left. `size0` is its size |

Any prop from `directing.md` works too. To set off a piece from a later scene on the same page:
`"cues": [{"piece": "crumple", "unfold": 0.6, "fold": 2.3}]` (by `kind`, or by `id` if you gave one).

## Characters

They are flattened like cut-outs on the page. `place` also takes `size` (0.95 suits a hero) and `at` (when they spring up).

- `leap`: `to`, `toz`, `high`. Past z 5 they land on the desk and fill out into full 3D. In later scenes put `"real": true` in `place`.
- `ride`: sits on the paper plane of this page; use `"sit": true` in `place`.

## On the desk (`desk`, scene 1 only)

`{"kind": "page", "image": "planner.png", "x": 1, "z": 7.5, "h": 3.3, "turn": -8}` lays the user's own printed thing on the desk;
also `pencil`, `mug`, and any prop. The front edge of the book is at z 4.8. Do not commit the user's picture.

## Making it work

- Give a page at least 3 seconds: the turn and the pop-up use the first two.
- Titles sit over the upper left of the sky, so put the sun and moon at x 1.3 or more.
- Keep the hero between z 2.5 and 3.2, in front of the scenery.
- There are no paper sounds; the sound is the narration.
