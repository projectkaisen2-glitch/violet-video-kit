# Blake EP01 · opening (0–11 s) · storyboard scene

One living scene: a desk under a lamp. `R(t)` sets the whole picture for time `t` (seconds).
No CSS animations or transitions, no `Date`, randomness only through the seeded `rng()`.

| File | What it is |
|---|---|
| `head.html` | fonts (from `fontpack/fonts/`), palette, CSS, SVG ink filters |
| `letters.js` | hand-made stroke paths: marker scrawl, red pen, the pencilled name |
| `builders.js` | the real things: answer sheet, examination book, stamp, pencil, desk, caption plate, TikTok mock, safe-zone guides |
| `scene.js` | timing table (`VO`, `EV`), layout, camera and lamp keys, `R(t)` |
| `build.py` | joins the four files into `scene.html` |
| `shoot.py` | renders the 8 key frames and the contact sheets into `out/` |
| `canvas.py` | writes the Design Canvas pages into `/code/.plans/designs/` |

```
~/.violet-venv/bin/python build.py
~/.violet-venv/bin/python shoot.py            # out/k1..k8.png, out/k1_ui..k8_ui.png, out/sheet.jpg, out/sheet_ui_phone.jpg
~/.violet-venv/bin/python shoot.py --master   # the same frames at 1440x2560 -> out/master/
~/.violet-venv/bin/python canvas.py
```

Open one frame: `scene.html?t=3.55` (add `&ui=1` for the TikTok mock and the safe-zone guides).

## Re-timing to the real voice

`VO` in `scene.js` holds estimated word starts. Replace them with the word timings of the final WAV:
every event in `EV`, every caption word and every camera key is tied to a word, so the scene re-times itself.

## Notes

- The world is laid out at `zoom:2` so close-ups and ink edges stay sharp. It is flat in the DOM:
  paint order is DOM order, and every element carries the whole camera transform.
- Shoot every frame from a fresh load of `scene.html?t=...` and wait until two screenshots in a row
  are identical (`shoot.py` does both). Otherwise a shot can miss raster tiles of the big paper layers.
- The voice estimate, the invented form text and the TikTok mock strings are placeholders.
