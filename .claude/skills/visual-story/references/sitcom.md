# The `sitcom` look

Flat 2D with thick ink lines that wobble, fast cuts, loud packed sets and two or three characters who react to each other.
Good for jokes and for teaching through a conversation. Full example: `examples/five-jobs-sitcom`.

## A scene

```json
{
  "who": "mali", "say": "ลุง! | มันทำงานเสร็จก่อนหนูตื่นอีก!", "mood": "shock",
  "set": "shop", "camera": "wide", "shake": true, "vivid": true,
  "place": {"mali": {"x": 190}, "lung": {"x": 500, "y": 1400}},
  "do": [{"who": "mali", "do": "panic", "at": 0}],
  "pc": {"mode": "cook"}, "pause": 0.4
}
```

- **who**: the speaker. One speaker a scene; the caption shows their name.
- **set**: `kitchen`, `jelly`, `cats`, `sauce`, `shop` (computer repair), `mess` (paper everywhere), `dojo` (skill school).
- **camera**: `wide`, `two`, `close` (on the speaker). Places are pixels: `x` 0-1080, feet near `y` 1430, `size` .8.
- **vivid**: stronger set colours, for the first and last scene. Otherwise sets stay softer than the characters.
- **pc**: a computer with arms, `cook`, `type` or `done`. It takes the place of the fridge.
- **do**: `panic`, `point` (`up`), `you`, `shrug`, `think`, `lookup`, `stare`, `peek`, `grab`, `hop`, `smile`, `walk`, `leave`, `arrive`. `at` takes seconds or `"c2"`.
- Feelings: `{"do": "face", "f": "shock", "at": "c2", "for": 99}` with `shock`, `scared`, `cry`, `sus` or `smug` (the uncle only). Put it last in `do`.
- Keep the speaker moving: `dash` (runs side to side, `r` px), `jolt` (startled jump), `fall` (topples; place near x=640 so the head stays in frame), beside `walk`. The `prop` can move too: `from` (slides in from that x, `dur` s), `hop` (bounce px), `chase` (sways after a dashing speaker, px).
- **badge**: a short tag on the scene, such as `"ตอน 2/7"`. **follow**: `true` on the last scene shows a follow button that a
  finger presses in the last 2.5 seconds; give that scene `"pause": 1.5`.
- **cast** kinds: `uncle`, `nephew`, `niece`, `soy`.

## Lesson cards: `teach`

A card at the top over a blurred set. Shrink the characters (`size` .7) so they stand below it. One idea a card.

| `kind` | Shows | Fields |
|---|---|---|
| `task` | number, what to type, the result | `n`, `items` (two lines, 17 characters each), `pic`, `at` |
| `save` | five numbered lines to save | `head`, `items` |
| `prompt` | a chat box being typed into | `head`, `items`, `speed` |
| `list`, `compare` | points, or two sides | `head`, `items` |

`pic`: `site`, `files`, `table`, `poster`, `toon`, `photo`, `ad`, `phone`, `bills`, `plan`, `script`, `board`, `voice`, `book`.

## Voices and feeling

Each character can have a voice. `"cast": {"mali": {"kind": "niece", "clone": "voice/me.wav", "cloneText": "..."}}`
clones the user's own sample for that character; the others keep the `narrator` voice. `mood` on a cloned line changes
pitch, melody and pace: `calm`, `shock`, `panic`, `excited`, `curious`, `sad` (needs `pip install pyworld`).
A real recording with real feeling always beats it: save it as `voice/<scene>.wav`.

## A clip people save

1. Scene 1 shouts the result, with the title on screen. No greeting.
2. Three to five cards, the best one last. Tease it in the scene before.
3. A `save` card that repeats every line, held about 1.8 seconds.
4. End with what the next clip gives them, "กดติดตามไว้", and the `follow` button. Put a question to answer in the
   comments in the title, and use the answers for the next clip.

## Teaching an app click by click

`teach: {kind: "screen", view, head, items: [{at}], text}` draws a stand-in for the Claude desktop app, labelled "ภาพจำลอง".
`view` is `download`, `code`, `env`, `folder`, `mode`, `attach` (the + menu), `type`, `approve` or `result`; each `items[].at` is one click
(a caption such as `c2`, or `c2+0.6`). `text` is what gets typed in `type` and `result`. Check the buttons against the official docs first,
because the app changes.
Also: `folder` (its name), `pick` (which menu row), `modeName`, `file` and `rows` (approve), `pic` (a `PICS` name for `result` and `attach`),
`slash` (the command shown after picking Slash commands).

`kind: "phone"` does the same on a phone with a finger that taps, for one presenter beside it (`place` x 215, size .74). `view`:
`light`, `shots`, `talk` (`rows`), `home`, `pick`, `cut`, `text` (`typed`), `caps`, `cover`, `post` (`rows`, `full`). `sheets` (the app's + menu) and `grid` (a
spreadsheet: `cells`, `steps: [{c, t, v, range, set, fast}]`, one per `items[]`; a typed formula also shows large). `prop: {pic}` puts one
`PICS` drawing beside the speaker on the title scenes. Examples: `examples/phone-sell-clip-sitcom`, `examples/money-sheet-sitcom`.

The user's current format: ลุงชิต alone, no story and no jokes, straight to the numbered steps. Say only the key words
(press what, choose what), 2-6 words a caption; the step number goes on the phone's heading, never in the speech.

## Voices without a recording

Thai lines of one or two short words blur together. Give each caption part a full phrase, put a comma before every `|` in `tts`, spell cell names
(`บีสอง`), and transcribe the files to find misheard words before rendering. Do not fix clarity with EQ or pitch: the user heard that as broken.

Each `cast` entry can have its own free voice: `voice: {voice, pitch, rate, plain, clear}`. Prefer natural voices with `plain: true`
(no pitch, speed or mood change): the user heard raised and boosted voices as broken. The user's
choice is ลุงชิต in `th-TH-NiwatNeural`, rate -9%, as in `examples/twelve-nights`. Without `plain`, a scene's `mood` changes pitch and speed;
`clear: true` adds EQ and compression, so use it only when the user asks.

`"narrator": {"phrased": true}` reads each `|` phrase on its own and joins them with a set breath (`breath`, default 0.22 s), so a Thai voice pauses only where the script has `|`. Put `|` wherever a pause is wanted; spaces between Thai words inside a phrase are removed.
