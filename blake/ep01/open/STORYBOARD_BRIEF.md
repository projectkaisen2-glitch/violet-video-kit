# Blake EP01 — opening test (first ~11 s) — director's brief

Owner language: Russian. On-screen text: English. This brief is the single source for the storyboard.

## 0. Hard facts

- Channel: Blake (author's channel). Platform: TikTok, vertical 9:16.
- Work canvas: 1080x1920 CSS px. Final master: 1440x2560 (Playwright `device_scale_factor` 4/3). 30 fps.
- Stage now: storyboard key frames only. No video yet. After the owner approves the storyboard, the SAME scene source is animated into a ~11 s test.
- Rules file (read in full): `/code/.uploaded_artifacts/10745.md`. Take from it the rules of staging, depth, motion, readability, transitions and approval. Do NOT carry over old YouTube plates (#FFE600 frame + dotted line + caps plate), intros, end cards or templates of the VIOLET channel.
- Previous attempt failed: stock clips + blurred background + text on top. This must be the opposite: an authored motion scene where an action happens inside the frame.
- The method ("a different way to learn") is NOT revealed in the script. Do not invent it. It is not part of these 11 s.

## 1. Voice-over for the test (approved, do not change)

1. "I hate studying. But I got good grades."
2. "I did well on my final exams. I passed my college exams, too. I just had to drag myself through every damn one."

No final WAV yet. Timing below is an estimate; every event must be keyed by a named time constant so that it can be re-timed from word timings later.

## 2. Concept: "The A+ on the paper that says I hate this"

One continuous living scene (one world, one take, ~11 s): a desk at night under a desk lamp, exam papers on it.

- The contrast lives in ONE object from the first frame: a thick black marker scrawls "I HATE STUDYING." with pressure straight across an exam answer sheet. Then the teacher's red pen writes "A+" on the same sheet and circles it. The hate and the grade share one sheet.
- "Final exams / college exams": more graded papers land on the desk, one after another, in a cascade toward the viewer.
- "Drag myself through every damn one": the hand-written letter "I" (the narrator) leaves its own sentence and is dragged, in three heavy pulls, through every graded paper. It leaves a long black marker smear. It ends slumped on its side in the foreground.

The letter "I" from the first-person sentence is the recurring typographic hero of the whole episode. Wow moment (planned first): the "I" slides out of "I HATE STUDYING." and is dragged through the pile.

Styles used in these 11 s (from the six approved): 1 typographic/graphic motion (lead: scrawl, the "I", the smear continue across beats), 4 spatial motion (tilted camera, depth of field, lamp light, crane-up reveal), 6 animated collage (paper documents as layered objects), light touch of 3 illustrative (hand-drawn strokes). Styles 2 and 5 are saved for later parts of the episode.

## 3. Look

### 3.1 Palette — every colour comes from a real thing on a student's desk
| Role | Colour | Source |
|---|---|---|
| Paper | warm white, about `#F4F0E6` | exam sheet |
| Marker ink | near-black `#0E0E10` | black marker (hate, the "I", the smear) |
| Red pen | `#E3261C` | teacher's pen, stamp ink |
| Highlighter | `#FFE83A` | caption plate |
| Form print | muted green, about `#3E8F6E` in tints | bubble answer sheet print |
| Exam book | light blue cover about `#BFD6EA`, dark blue print `#1F2F6B` | college examination book |
| Desk | dark warm wood (stylised, subtle grain), about `#2A1D17` -> `#4A3326` in the light | desk |
| Light | warm lamp pool, falls off to dark at the frame edges | desk lamp |

Meaning: black = the narrator's feeling. Red = the system's verdict. Yellow = our caption voice. Keep this mapping for the whole episode.
The frame must not look monochrome dark. Bright paper is the largest area in every key frame.

### 3.2 Type
- Marker scrawl: NOT a font. Hand-authored single-stroke capital letters (SVG paths, round caps/joins, thick stroke, slight irregularity, rough ink edge through a subtle displacement filter). Stored as editable path data. Written on with stroke-dashoffset, so the storyboard and the animation use the same paths.
- Red pen: hand-authored thin stroke paths for `A`, `+`, `-`, circle (drawn twice, not closed perfectly), underline.
- Printed forms: `TeX Gyre Heros Cn` (Helvetica Condensed look) + `IBM Plex Mono` for small form numbers.
- Stamp: `TeX Gyre Heros Cn Bold`, caps, red, in a double frame, slightly rotated, uneven ink.
- Captions: `Bricolage Grotesque` weight 800, slightly condensed (wdth about 85), sentence case, black on the highlighter plate.
- All fonts come from `/code/projectkaisen2-glitch/violet-video-kit/fontpack/fonts/`. No other fonts, no network fonts.

### 3.3 Caption plate (the only non-diegetic text)
- An opaque highlighter-yellow swipe (looks like one pass of a highlighter: slightly uneven ends, not a perfect rectangle), black text, soft shadow. Screen space, fixed zone, left aligned: x 60..880, y about 1240..1400. Max 2 lines. Text size >= 64 px at 1080 width.
- Enters as a swipe of fill from left to right, then the words appear with the voice. No dimming strips, no outlines, no subtitle shadows.
- While the scrawl itself says the phrase ("I HATE STUDYING."), there is NO caption. No duplicated text.

### 3.4 Motion character (shared by the whole episode)
- Hand pressure: strokes start fast and stop hard. Objects have weight: they land, the shadow closes, one soft settle, no bounce loops.
- Camera is calm and has a reason every time. No shake, no whip.
- One main motion at a time. The next motion starts slightly before the previous one ends.
- No decoration: no glow, particles, lens flares, film grain overlays, stickers. Paper fibre and ink edge roughness are material, keep them subtle. The dark frame edge is the lamp falloff, not a vignette effect.

## 4. Objects (build each with full anatomy; all are flat documents, which code renders at a professional level)

1. Bubble answer sheet (generic US-style OMR sheet, drawn from memory, NOT a copy of a branded form; no "Scantron" word or logo). Letter proportions 8.5:11. Green print: header band, title `FINAL EXAM`, fields `NAME`, `DATE`, `SUBJECT`, `SCORE`, a `GRADE` box top right, timing marks down one edge, numbered rows with bubbles A B C D E in columns, many bubbles filled with pencil graphite (irregular fill). `NAME` is filled by hand: `Blake`. Leave `SUBJECT` blank. Three sheets in total (sheet 1 carries the scrawl).
2. College examination book ("blue book", generic, from memory): light blue cover, dark blue print, title `EXAMINATION BOOK`, fields `NAME`, `SUBJECT`, `INSTRUCTOR`, `SECTION`, `DATE`, `GRADE`, staples on the fold, slightly thicker than a sheet. `NAME`: `Blake`. Two books.
3. Desk: dark warm wood, subtle grain, lamp light pool. One or two real small props are allowed only if they look professional top-down and do not steal focus (for example a yellow No. 2 pencil with ferrule and pink eraser, out of focus in the foreground). If a prop looks like an icon, remove it.
4. Marker scrawl `I HATE STUDYING.` on sheet 1, two lines: `I HATE` / `STUDYING.` Very large. The period is a hard pressed dot.
5. Red marks: `A+` circled twice (sheet 1), `A` and `A-` (sheets 2, 3), stamp `PASSED` (both exam books).
6. The dragged "I" and its smear: the same hand-made "I" glyph; the smear is a thick black path with dry-marker texture that gets thinner and breaks toward the far end.

Invented page text (must be flagged for the owner as "[Текст на странице — моя формулировка]"): `FINAL EXAM`, `EXAMINATION BOOK`, the form field labels, the name `Blake`, grades `A+`, `A`, `A-`, stamp `PASSED`. Nothing else is invented: no subject names, no scores, no dates, no question text.

Not drawn on purpose (honesty, rule П5): hands, a pen body, a person, a lamp body. Code draws these as icons. The marker and red-pen lines write themselves (write-on).

## 5. Space and camera

- The desk is a 3D plane (CSS perspective). Sheets lie on it at slightly different heights, with soft contact shadows; upper sheets shift slightly more with camera moves (parallax).
- Depth of field: the far part of the desk and, in low-angle frames, the near foreground are soft. Focus sits where the action is.
- Low angle = tilt of about 28..35 degrees looking from the bottom edge of the sheet toward its top. Text on the tilted sheet must stay easily readable.

## 6. Beats, estimated timing, events

| Beat | Time (s) | Voice | Main action (one focus) | Camera |
|---|---|---|---|---|
| A | 0.00-1.75 | "I hate studying." | Marker writes `I HATE` then `STUDYING.` then punches the period. At t=0 the `I` is already written and `H` is in mid-stroke: the first frame is already moving. | Low angle, close on the scrawl. Slow push. The sheet header is far, soft and dim: the GRADE box is empty. |
| B | 1.75-3.80 | "But I got good grades." | KEY TRANSITION. The camera cranes up to near top-down and pulls back; focus and lamp light move to the sheet header. On "grades" the red pen writes `A+` in the GRADE box, then circles it twice. Caption swipes in: `But I got good grades.` | Crane up + pull back. Whole sheet 1 visible at the end, with desk around it. |
| C | 3.80-5.70 | "I did well on my final exams." | Sheets 2 and 3 slide in and land below sheet 1, overlapping in a cascade toward the viewer. Red `A` and `A-` are written as each lands. Caption: `I did well on my final exams.` | Slow drift down the cascade. |
| D | 5.70-7.70 | "I passed my college exams, too." | Two blue exam books land further down the cascade. Red stamp `PASSED` hits each (on "passed" and on "too"). Caption: `I passed my college exams, too.` | Drift continues. Scrawl on sheet 1 still visible at the top of frame. |
| E | 7.70-9.00 | "I just had to drag myself..." | Camera moves back to the scrawl. The letter `I` tips over and slides out of `I HATE STUDYING.`; a gap stays where it stood. Caption: `I just had to drag myself` | Push in on the `I`, tilt returns toward low angle. |
| F | 9.00-11.30 | "...through every damn one." | Three heavy pulls on "every", "damn", "one": the `I` is dragged toward the viewer across sheet 2, sheet 3, both exam books, leaving the black smear across the red grades. Each paper shifts a little when the `I` is pulled over it. Last pull: the `I` flops on its side in the foreground. Hold >= 0.8 s. Caption: `through every damn one.` | Low angle travel with the `I`. Final frame: big slumped `I` in the foreground, smear leading back through the graded papers to the small far `HATE STUDYING.` |

## 7. Key frames for the storyboard (8 frames, exact 9:16)

Each key frame is the scene function evaluated at one time `t` (not a separately drawn slide).

| Key | t (s) | Moment |
|---|---|---|
| K1 | 0.00 | First frame. `I` written, `H` in mid-stroke. Low angle, macro. |
| K2 | 1.50 | `I HATE STUDYING.` complete, period just punched. Before the key transition. |
| K3 | 2.30 | Key transition at about 50 %: camera half-way up, header coming into focus and light, caption swipe in progress, red pen not yet down. |
| K4 | 3.55 | After the key transition: whole sheet, red `A+` circled, caption complete. |
| K5 | 5.40 | Sheets 2 and 3 landed, `A` written, `A-` being written. |
| K6 | 7.30 | Both exam books landed, first `PASSED` stamped, second stamp just hit. |
| K7 | 8.90 | The `I` has tipped and slid out of its sentence; smear starts; gap in the sentence visible. |
| K8 | 10.80 | Final composition: slumped `I` in the foreground, smear through every graded paper. |

### Russian captions under the frames (use this wording; keep it short and plain)

- K1 · 0,0 с · Голос: «I hate studying.» · Движение: чёрный маркер с нажимом пишет фразу прямо по экзаменационному бланку. Кадр начинается уже в движении: «I» написана, дописывается «HATE». · Внимание: идёт за концом линии, слева направо.
- K2 · 1,5 с · Голос: «…studying.» · Движение: дописано «STUDYING», маркер с силой ставит точку. Камера медленно наезжает. Оценки на бланке ещё нет: шапка бланка далеко, не в фокусе. · Внимание: вся фраза, затем точка.
- K3 · 2,3 с · Голос: «But…» · Ключевой переход, середина. Камера поднимается над столом и отъезжает, резкость и свет лампы переходят на шапку бланка. Жёлтая плашка-маркер протягивается слева направо. · Внимание: уходит от надписи вверх, к пустой графе GRADE.
- K4 · 3,55 с · Голос: «…I got good grades.» · После перехода. На слове «grades» красная ручка пишет «A+» и дважды обводит. Ненависть и оценка на одном листе. · Внимание: красная «A+», потом плашка.
- K5 · 5,4 с · Голос: «I did well on my final exams.» · Движение: ещё два бланка ложатся каскадом к зрителю, на каждом красная ручка пишет оценку. Камера плавно идёт вниз. · Внимание: новая красная оценка на только что упавшем листе.
- K6 · 7,3 с · Голос: «I passed my college exams, too.» · Движение: ложатся две голубые экзаменационные тетради колледжа, на каждую бьёт красный штамп PASSED. · Внимание: удар штампа.
- K7 · 8,9 с · Голос: «I just had to drag myself…» · Движение: камера возвращается к надписи. Буква «I» заваливается и сползает из своей фразы, за ней тянется жирный след маркера. На её месте остаётся пустота. · Внимание: буква «I».
- K8 · 10,8 с · Голос: «…through every damn one.» · Движение: три тяжёлых рывка на «every», «damn», «one» протаскивают «I» через все работы поверх красных оценок. Листы сдвигаются под ней. В конце «I» лежит на боку, кадр держится около 1 с. · Внимание: от «I» вверх по следу, через оценки к далёкой «HATE STUDYING.»

## 8. Readability on a phone, TikTok interface

Safe zones at 1080x1920 (organic post, conservative): top 240 px, bottom 440 px, left 60 px, right 180 px (the right rail of buttons is in the lower half).
- Everything the viewer must read or follow (scrawl, red grades, stamps, the `I`, captions) sits inside x 60..900, y 240..1480.
- Captions sit above y 1400.
- The picture itself continues under the interface (desk, papers), never empty bands.
- Must-read text >= 64 px at 1080 width; secondary readable text >= 40 px. Small form labels are texture, not must-read.
- Check each key frame with a TikTok interface overlay (top tabs, right rail, bottom user name, description, sound line) and at phone size (about 300..390 px wide).

## 9. Self-check before showing (rule §12, answer with evidence, not yes/no)

Per key frame: what is said and what the viewer sees; is it one picture where things affect each other; what moves besides the camera; where is depth (layers, light, shadow, focus); do the documents look like the real things; would a professional motion designer release this frame; what is there only for show (remove it). Check the 8 frames side by side: neighbours must differ in framing, light and main motion.
