# Directing the characters

## story.json

```json
{
  "style": "clay",
  "voice": "scenes",
  "narrator": {"voice": "th-TH-NiwatNeural", "rate": "-2%"},
  "cast": {"mew": {"kind": "cat", "scarf": "#e2574c"}},
  "scenes": [{
    "tag": "small label, scene 1 only",
    "title": ["บรรทัดแรก", "*บรรทัดเน้น"],
    "say": "คำพากย์ | ขีดตั้งคือจุดตัดซับ",
    "set": "kitchen", "camera": "mid",
    "place": {"mew": {"x": 0, "z": -0.3, "face": 0, "sit": true}},
    "props": [{"kind": "stool", "z": -0.3}],
    "labels": [{"text": "+20 นาที", "x": 785, "y": 1130, "at": 2.6}],
    "do": [{"who": "mew", "do": "eat", "at": 0, "for": 2.5}]
  }]
}
```

- **title**: two lines, up to about 16 characters each. `*` marks the coloured line.
- **say**: also the captions. Put `|` where a caption should change; aim for under 25 characters each.
- **Units**: a character is about 2 tall. `x` runs left to right, comfortably -0.8 to 0.8. `z` is towards
  the viewer. `face` and `turn` are degrees: 0 faces the viewer, positive turns to the viewer's right.
- **night**: `true` turns the set to evening, in any look.
- **shot**: shows a picture from the story folder in a card, for selling or explaining a real thing:
  `{"image": "page.png", "moves": [{"x": 527, "y": 746, "w": 1054}, {"at": "c2", "x": 260, "y": 465, "w": 500}]}`. Each move
  is the centre and width of what to show, in picture pixels. The card sits on the left, so place the character at `x` 0.7.
- **backdrop**: a picture from the story folder that fills the frame (1080x1920; other shapes are cropped to fit).
  Rigged characters stand in front of it, without the set or floor. Keep y 220-620 calm for the title and y 1470-1620
  for captions, and leave ground where feet go.
- **sprites**: the user's own characters, as transparent PNGs in several poses. In `cast`:
  `{"mimi": {"poses": {"smile": "smile.png", "point": "point.png"}}}`. In a scene:
  `"sprites": [{"who": "mimi", "x": 540, "y": 1420, "h": 760, "poses": [{"pose": "smile", "at": 0}, {"pose": "point", "at": "c2"}]}]`.
  `x`, `y` are where the feet stand and `h` the height, in pixels. They squash on each change of pose and breathe with
  the voice; they cannot walk or bend. Give every pose the same canvas size and foot line, or the character jumps.
- **camera**: `wide`, `mid`, `close`. `orbit` is how many degrees it drifts (8 by default).
- **labels**: pixels in the 1080x1920 frame, centred on x, y. Keep them between y 700 and 1400. `"align": "left"`
  starts them at x, for lists; `size` is the text size in pixels.
- **at / for**: seconds from the start of the scene. Leave `for` out to use an action's natural length, or
  the rest of the scene for the ones that keep going. `"c3"` means the moment caption 3 appears, `"c3+0.5"` half a
  second later; as `for`, it means "until then". Prefer these: they stay right when the voice changes. Long
  captions get split, so count them in what `sheet` prints.

## Cast

`kind`: `cat`, `dog`, `rabbit`, `bear`, `girl`, `boy`. Optional: `color` (fur or skin), `shirt`, `pants`,
`scarf`, `shoes`, `food` (what is on the spoon). For people also `hair` and `hairstyle` (`short`, `long`,
`bun`,
`pony`, `twin`, `flow` for hair to the middle of the back) and `glasses` (`true` or a frame colour). Give each character one strong colour so viewers can tell them apart.

## Actions

| Lasting | |
|---|---|
| `sit`, `stand` | down onto or up from a seat; start seated with `"sit": true` |
| `walk` | `to` (x), `toz` (z); turns to face the way it goes |
| `turn` | `to` degrees |

| Passing | |
|---|---|
| `eat` | `speed` 1 is calm, 2.4 is wolfing it. Seated: from a bowl on a table. Standing: bowl in hand |
| `drink`, `read`, `phone`, `type` | the cup, book or phone appears in the hand |
| `look` | `side`: `left`, `right`, `up`, `down`, `both` |
| `bow`, `wave`, `nod`, `shake`, `clap`, `point` | `wave` takes `side: "right"`; `point` takes `left`, `right`, `up` |
| `think`, `idea`, `surprise`, `sad`, `sleep`, `rub` | `rub` is the belly; add `"mood": "full"` for a happy one |
| `cheer`, `jump`, `dance`, `heart`, `release` | `heart` is hands on the chest; `release` opens the arms upward |
| `write`, `fold`, `pick`, `burn` | seated at a table: write on `paper`, fold a slip, lift one from a `jar` at `x`, let one fall into a `firebowl` |
| `pray`, `sweep` | palms together with eyes closed; a broom |
| `talk` | the mouth follows the real narration; `"hands": false` keeps the hands still |

Different passing actions can overlap, such as `look` during `rub`, but two that use the same hand will fight.

## Props and sets

Props: `stool`, `chair`, `sofa`, `table` (`w`), `bowl` (`food`, `empty`: seconds until it is eaten), `plate`,
`cup`, `bed`, `plant`, `tree`, `clock` (`from`, `to` in hours, `at`, `for`), `window`, `picture`, `lamp`,
`shelf`, `phone`, `laptop`, `book`, `box`, `ball`, `candle` and `firebowl` (lit from `at` to `until`), `jar` and
`slips` (`count`, filling from `at` over `for`), `paper`, `pen`, `notebook`, `moon`, `stars`. All take `x`, `y`, `z`, `turn`, `size`, `color`.
Table tops are at y 0.66. Wall things hang at y 1.2-1.6 so they stay below the title.

Sets: `studio` (plain, best for explaining), `room`, `kitchen`, `bedroom`, `garden`.

Packed 2D sets, for `cartoon` only: `study` (bedroom at night), `village`, `forest`, `sky` (flying over the sea, everything
streams past). Choose these when the user wants rich backgrounds or says the picture looks empty.

- `"night": true` turns `village` and `sky` to night (lamps, stars, lanterns).
- `"paint": 0.7` draws the set as an uncoloured pencil page that fills with colour from the middle at that time
  (`"c2+0.5"` works too). A large number such as 99 keeps it uncoloured for the whole scene.
- `place` also takes `y` (height above the ground) and `size`; `ride` keeps someone seated in the air.
- Prop `crumple` is a ball of paper: `size0`, then `unfold` and `fold` (seconds into the scene) make it a sheet and then
  a paper plane, `rest` is the plane's height and `turn` its heading. Use -9 for both to start as a plane.
- Use `mid` or `wide`; `close` crops the detail away. See `examples/next-year-2d`.

Seating that lines up: put the seat at the character's own `x` and `z`, the table 0.67 further forward, and
the bowl 0.55 forward at y 0.66. To stand up freely, leave the table out of that scene.

## Making it read

- Give a beat about 1.2 seconds or more. Quicker than that and viewers miss it.
- Start scene 1 mid-action at `"at": 0`, so the first frame already moves.
- Act on the word: when the voice says "ลุก", the character rises. Print timings with `sheet`, then set `at`.
- React. A second character who looks, nods or claps makes the first one matter.
- Finish a bow or wave about half a second before the end, so the last frame is a face.
- With two characters, use x near -0.5 and 0.55 and turn them slightly inward.
