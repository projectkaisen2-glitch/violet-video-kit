# Blake EP01 — opening, concept v2 "The A inside HATE" — director's brief

Stage now: ONE concept, TWO static key frames. No other frames, no animation.
Owner language: Russian. All text inside frames: English.

## 0. Hard facts
- Vertical TikTok video, 9:16. Work frame 1080x1920, final master 1440x2560.
- Approved voice line for these two frames, verbatim: "I hate studying. But I got good grades."
- Frame 1 stages the first thought. Frame 2 shows what changes on "But" and how the viewer discovers the contradiction. Frame 2 also shows the subtitle style.
- Version 1 (desk, exam sheets, marker scrawl, a letter dragged across papers, brown-beige light, yellow caption plates, hand-written lettering) was NOT approved. Do not carry over any of it. It is archived in `blake/ep01/open_v1_desk/`.
- Direction given by the owner: dark, stylish, layered hybrid 2D/3D motion. Reference for precision of composition, light, materials and typography: Apple product films. More spatial depth and more layers than Apple. Volumetric objects, crisp 2D graphics and typography take part in ONE action. No brown base, no beige-yellow cast, no cartoon palette. Bright colour only as a meaningful accent that leads the eye. Depth through fore/mid/far planes, overlaps, directional light, contact shadows, perspective; blur only locally. Adult, product-grade look with detail that still reads on a phone.

## 1. The idea
The grade was inside the word all the time.

"I HATE STUDYING." stands in a dark studio as a precise typographic sculpture: solid letters, heavy, cold light. The viewer reads the sentence and nothing else.
On "But" the cold light leaves, the camera moves around the sculpture, and one letter turns out to be different from the others: the **A** inside **HATE** switches on in the accent colour and steps forward, and a **+** arrives beside it. The viewer now reads **A+** inside **HATE**. Same object, same place, second meaning. Nothing is replaced: the hate stays in the frame, and the grade shines out of it.

Why it fits: the contradiction is one picture, not two. It needs no explanation and reads in under a second on a phone.

## 2. Scene
- Environment: a dark studio "limbo". A wide stepped plinth (three broad steps rising away from the camera) of dark satin material. Far behind: a tall narrow vertical light slit / light panel in the back wall (gives the far plane, rim light and a sense of room). Nothing else. No props.
- Sculpture: three lines of solid extruded letters, each line stands on its own step, facing the camera:
  - far, top step: `I`
  - middle step: `HATE` (the largest line, the hero)
  - near step: `STUDYING.`
- Type: clean heavy grotesque capitals, tight tracking, optically even spacing. Choose between `InterDisplay-Black.otf` and `ArchivoBlack-Regular.ttf` from `fontpack/fonts/` by how the `A` looks alone as a grade and how `HATE` reads; say which one and why. Small precise chamfer on the front edges so the edges catch light. No hand-made, script or decorative lettering.
- Materials: letter front faces cool off-white satin (they must read instantly); letter sides and backs dark graphite. Plinth: blue-black satin with soft reflections of the letters and of the light. The `A`: looks identical to the other letters in frame 1; in frame 2 its front face is an emissive vermilion surface (like a lit panel behind frosted glass, even, not a neon tube, no bloom halo beyond what real light gives).
- Palette: base blue-black / graphite (about `#06080B` .. `#161B22`), letters cool white (about `#E8ECF0`), ONE accent: vermilion / international orange (about `#FF4A1C`). No other hue. Meaning of the accent in the whole episode: the system's verdict (grades). Subtitles are white.

## 3. Frame 1 — "I hate studying."
- Camera: slightly below the middle of `HATE`, looking slightly up, a little off-axis (about 10-14 degrees to the left) so the extrusion sides are visible and the letters loom. Calm, exact composition.
- Light: one hard, cold-white key from upper left, grazing. Letters throw long clean shadows across the steps. Light falls off toward the frame edges. The far slit is dim and cold. No accent colour anywhere in this frame.
- Screen targets at 1080x1920: the three lines form one left-aligned block inside x 70..900, y about 320..1230. `HATE` spans the full block width with cap height about 300-340 px. `STUDYING.` spans the same width. `I` sits above the `H`. The sentence must be readable at 360 px frame width in under a second.
- Motion that this still belongs to (for the caption, do not animate now): on "I", "hate", "studying" each line drops onto its step with weight; the period lands last. The still is the moment right after the period lands.
- No subtitle in this frame: the scene itself says the phrase.

## 4. Frame 2 — "But I got good grades."
- What changed: the cold key has swung away and dimmed (shadows are longer and softer, fronts of the ordinary letters are now dark grey but STILL readable); the camera has arced to the other side (about 18-24 degrees to the right), moved lower and pushed in by about 10-20 %; the `A` has slid forward out of its row by about a third of the letter depth and its face is lit vermilion; its light spills on the inner sides of `H` and `T`, on the step, in the reflection, and rims the nearest letters of `STUDYING.`; a flat, razor-sharp vermilion `+` (2D graphic in the plane of the A's face, optical size of a real grade superscript) stands at the upper right of the `A`, in front of the `T`.
- Optional crisp 2D line: one thin precise vermilion ring being drawn around `A+` (about 85 % of a turn, like the mark a teacher puts around a grade, but exact, not hand-drawn). Keep it only if it looks intentional and premium; if it clutters, remove it and say so.
- Readability: `A+` is the brightest and most saturated thing in the frame and the first thing seen. `I H_TE STUDYING.` remains readable as the same sentence, so the hate and the grade are in one picture.
- Depth: three clear planes (near row `STUDYING.` + step edge; hero row with the lit `A`; far `I` + back slit). Use overlap, perspective convergence across the rows, contact shadows, and a slight local defocus only on the far plane or the extreme foreground.
- Subtitle (the proposed style for the whole episode): `But I got good grades.` in `Inter Display` SemiBold or Bold, sentence case, white (about `#F4F6F8`), size 64-72 px at 1080 width, max two lines, centred on x = 480, in a calm dark area below the sculpture at about y 1280..1400. No plate, no box, no outline; at most a very soft dark shadow for safety. Words not yet spoken are at about 40 % opacity and switch to 100 % when spoken; in this still all words are spoken. The subtitle must not cover the action.

## 5. TikTok interface and phone check
Safe area at 1080x1920: keep everything that must be read inside x 60..900, y 240..1480 (top 240 px tabs, bottom 440 px caption/description, right 180 px button rail in the lower half). The picture continues under the interface. Check both frames at 360 px width.

## 6. Technique and sources
- One editable, deterministic scene source in `blake/ep01/open_v2/` (repo `violet-video-kit`, branch `vorflux/blake-ep01-opening`). The whole picture is a function of time `R(t)`; frame 1 and frame 2 are two key times of the same scene (camera, light, A state, plus, ring, subtitle are all keyed), so the later animation reuses the same source.
- Real 3D with real light: three.js (vendored locally in the directory, no network at render time) inside headless Chromium through the existing Playwright venv `~/.violet-venv/bin/python` and `tools/violet_env.py`. Letters are extruded from the font file outlines. Use physically based materials, an area-light look with soft contact shadows, reflections on the plinth, filmic tone mapping. Because frames are rendered offline, quality can come from accumulating many jittered samples per frame (soft shadows, anti-aliasing, optional depth of field). 2D elements (subtitle, plus, ring) must be vector-sharp.
- Output: `out/k1.png`, `out/k2.png` (1080x1920), `out/pair.jpg` (both side by side), `out/pair_phone_ui.jpg` (both at 360 px width under a simple TikTok interface mock; internal check only, not shown to the owner). Confirm that 1440x2560 renders and matches the 1080 look.

## 7. Captions under the frames (Russian, one sentence each)
- Кадр 1 · «I hate studying.» — Зритель видит тяжёлую объёмную надпись I HATE STUDYING. на тёмных ступенях под холодным светом: на каждое слово строка с весом встаёт на свою ступень, последней падает точка.
- Кадр 2 · «But I got good grades.» — На «But» холодный свет уходит, камера обходит надпись, и буква A внутри HATE загорается и выдвигается вперёд, рядом встаёт плюс: оценка всё время была внутри этого слова.

## 8. Bar
Each frame must look like a still from a finished professional motion piece. Failure signs: flat grey CG look, plastic toy letters, washed-out or muddy darks, noisy or banded shadows, aliasing, uneven letter spacing, accent glow that looks like a cheap bloom filter, anything brown/beige, empty dead areas, text outside the safe area.
