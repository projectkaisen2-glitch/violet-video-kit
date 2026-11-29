# VIOLET: расширения HTML/JS-конвейера

Техническая ветка от 29.11.2026. Художественный план находится в
`experiments/pipeline/PLAN.md`; он и первые 8–10 секунд требуют отдельных
одобрений владельца. JPEG 93 остаётся стандартным режимом до выбора по сравнению.

## Окружение

Проверено на Arch Linux, Python 3.14.9, Node 26.13.0, ffmpeg n9.0.2,
15 GiB физической памяти без дискретной GPU. Запуск: `bash tools/setup_project.sh`.
Скрипт создаёт только `.venv-violet`, устанавливает `requirements-render.lock`,
`npm ci --ignore-scripts` и Chromium для Playwright 1.56.0. При уже установленном
браузере он используется повторно. Python 3.11 окружения Kokoro остаётся отдельным.
Системные ffmpeg/fontconfig и библиотеки Chromium должны быть установлены;
пакеты Arch управляются системой, их фактические версии записаны в отчёте.
`tools/setup_arch.sh` — прежний установщик, он не заменён и использует sudo.

```sh
.venv-violet/bin/python -m pip check
node tools/motion/prepare.mjs path/to/real.py path/to/new-highlight.html python
VIOLET_MOTION=1 .venv-violet/bin/python ep05/ed/build.py 01
PY="$PWD/.venv-violet/bin/python" VIOLET_MOTION=1 VIOLET_FRAMES=png bash ep05/ed/run.sh 01 h
```

Последняя команда — производственный рендер; исполнять только в разрешённом
этапе и отдельной тестовой копии. Существующие финальные MP4 неизвестного
происхождения не заменяются: для теста используйте новую копию/выходной каталог.
Режим без `VIOLET_MOTION=1` сохраняет прежние сборщики и сцены.
`VIOLET_FRAMES=jpeg` — прежний JPEG quality 93. `--frames png` меняет только
промежуточные снимки, не разрешение, FPS, подкадры или параметры x264.

## R(t) и средства движения

Сборщики EP04/EP05 с `VIOLET_MOTION=1` вставляют локальные GSAP, SVG Lottie Web и
`motion/runtime.js` до кода сцены. CDN и сетевые ресурсы при рендере запрещены.
Shiki исполняется Node при сборке, готовый HTML вставляется в сцену заранее.
Шрифты берутся из штатного fontpack; ничего не устанавливается в систему.

```js
const s = VioletMotion.scene();
s.window(windowElement, {start: .4, duration: .6, y: 24, scale: .95});
s.cursor(cursorElement, {start: 1, duration: .4, from: [40,80], to: [420,160]});
s.highlight(lineOutline, {start: 1.4, duration: .25});
s.mask(answerElement, {start: 2, duration: .5});
s.text(textElement, 'real source text', {start: 2, duration: .6});
s.transition(otherWindow, {start: 3, duration: .7, from: [0,0,1], to: [80,0,.86]});
const assets = VioletMotion.lottieLayer(container, animationData, {start: 3});
window.VIOLET_RESOURCES = [assets.then(render => s.layer(render))];
window.R = t => s.render(t);
// In standalone pages:
await Promise.all(window.VIOLET_RESOURCES);
await VioletMotion.ready(R);
```

Каждый адаптер выставляет своё состояние для любого t. У одного свойства
должен быть один владелец: для сложного движения используйте один `track()`
с явно определёнными границами. GSAP tween остановлен; ticker выключен после
создания и каждого R(t). Callbacks, CSS-анимации, Date.now, random без seed и
состояние «событие уже произошло» в R(t) не используются. Инициализацию делать
один раз; после удаления сцены вызвать `s.destroy()`.
Lottie: SVG, autoplay=false, loop=false, ожидание DOMLoaded и loaded_images для
изображений, goToAndStop по абсолютному времени, subframe=false. Внешние
ресурсы должны быть локальными. `VioletMotion.ready` ждёт шрифты/изображения.
При ошибке готовности рендер останавливается, не захватывает незагруженную сцену.

`VioletMotion.wordAt(words, "doesn't", occurrence, offset)` нормализует обе
стороны и бросает ошибку при отсутствии слова. Старый `common.js/at()` не
переписан: его контракт описан в AGENTS.md. JSON Kokoro не редактируется.

## Настоящий терминал

```sh
bash experiments/pipeline/record.sh "$PWD/experiments/pipeline/work/record-NEW"
.venv-violet/bin/python tools/cast_prepare.py session.cast new-terminal.json
```

Первая команда запускает реальный unittest до и после исправления в новой
папке. asciinema 2.4.0 пишет локальный asciicast v2, без upload/auth. Выход
ошибочного теста проверяется (1), исправленного — 0. Запись требует PTY.
`pyte` до рендера интерпретирует ANSI, стирания и движение курсора; экспортирует
HTML-снимки экрана с временными метками. Кадры сцены не исполняют shell.

```js
s.layer(VioletMotion.terminalLayer(preElement, terminalJSON,
  [[sceneStart, castStart], [commandWordTime, commandCastTime], [resultWordTime, resultCastTime]]));
```

Карта времени монотонна; записи могут удерживаться на нужном состоянии.
Карту строить по конкретной записи и JSON голоса, сверять таблицей П25.
Техническая fixture сжимает запись в одну секунду для теста, она не является
планом или образцом темпа производства.

## Рендер и возобновление

```sh
.venv-violet/bin/python tools/render_frames.py scene.html 0 10 new.mp4 --fmt h --frames png
.venv-violet/bin/python ep05/ed/render.py 01 0 10 test.mp4 --fmt v --frames jpeg
```

Старые позиционные аргументы render.py сохранены. По умолчанию восстановлен прежний выбор `min(10, max(3, CPU count))`
(на проверенном ноутбуке — 10 Chromium); верхнего программного лимита нет (`--workers`/VIOLET_WORKERS, положительное целое). Прежние 10 процессов снова доступны. Число процессов меняет параллелизм, не картинку; экспериментальное сравнение 2/4/6/10 находится в `experiments/pipeline/scene08/REVIEW.md`.
30 fps, пять подкадров при движении; `--full` — все пять всегда. x264 medium,
CRF16, high, yuv420p; h=2560×1440, v=1080×1920. ffmpeg ограничен двумя потоками.

Ключ включает исходники проекта, локальные ресурсы, собранные соседние файлы
сцены, статические ссылки HTML/CSS/JS, package-lock, Python lock/версии,
исполняемые файлы Chromium, ffmpeg, платформу и параметры изображения.
Ресурсы вне проекта и динамически вычисляемые пути объявляйте `--dependency PATH`.
Кэш `.motion-cache/<sha256>/` проверяет декодирование и размер каждого снимка.
Изменение ключа не переиспользует старые кадры. Ключ также используется в имени
сырого MP4 из run.sh. Ключ консервативен: изменение другого исходника может
вызвать лишний рендер, но не оставит устаревшую картинку.

Рендер одного выхода защищён flock. MP4 проходит ffprobe с подсчётом кадров и
полное декодирование до публикации; неудачное кодирование оставляет кэш и
не создаёт готовый MP4. Повторите ту же команду для продолжения. Готовый файл
переиспользуется только с соответствующим manifest и повторной валидацией.
`--keep-frames` сохраняет снимки для сравнения; обычно успешный кэш удаляется.

## Голос и звук

Kokoro запускается штатной командой из AGENTS.md в новую папку. Пример:

```sh
.venv-violet/bin/python tools/audio_quality.py normalize raw/01.wav raw/01.json texts/01.txt new-normalized
.venv-violet/bin/python tools/audio_mix.py mix-manifest.json new-dry --dry
.venv-violet/bin/python tools/audio_mix.py mix-manifest.json new-decorated
.venv-violet/bin/python tools/mux_voice.py raw.mp4 new-final.mp4 --voice new-normalized/01.wav --start .35
.venv-violet/bin/python tools/audio_quality.py check new-final.mp4 --target -14 --peak -1
```

Нормализация: измерение и второй проход loudnorm с measured_* и offset.
Если готовый PCM не достиг цели, применяется измеренная поправка усиления и
true-peak ограничение с oversampling 192 кГц и компенсацией задержки, затем
повторное измерение. Все проходы записываются, число сэмплов проверяется.
Цель голоса −16 LUFS ±0,2 и ≤−1 dBTP; финального микса −14 ±0,2, запас PCM
−1,5 dBTP перед AAC; закодированный AAC проверяется отдельно (≤−1 dBTP).
Если длительность изменилась, файл отклоняется, JSON не копируется.

`provenance.json` содержит хэши исходного/производного WAV, неизменённого JSON,
текста, измерения и проверки слов/тишины. Изменение темпа/тримминг здесь не
реализованы: такие операции требуют пересчёта таймингов и новой проверки.
`audio_mix.py` принимает независимые start/duration/offset/gain_db, короткие
fade и ducking музыки от голоса. Для эффектов обязательны recorded=true,
источник, лицензия и автор. Образец — `experiments/pipeline/audio-test.json`.
Файлы источников скачиваются отдельно по `audio-sources.json`; там хэши и права.
Озвучка, записи и готовые видео в Git не отправляются.

## Очередь, сдача и проверки

```sh
.venv-violet/bin/python tools/run_test_jobs.py /tmp/project-copy /tmp/test-queue /tmp/test-state
.venv-violet/bin/python tools/verify_video.py new-final.mp4 new-check-dir --fmt h --duration 10
.venv-violet/bin/python tools/check_sync.py voice.json events.json
# Generate the technical fixture first, using a newly recorded local cast:
node experiments/pipeline/build_diagnostic.mjs /path/to/record/terminal.json
.venv-violet/bin/python tests/pipeline/test_build.py
.venv-violet/bin/python tests/pipeline/determinism.py experiments/pipeline/out/diagnostic/fixture.html
.venv-violet/bin/python tests/pipeline/test_reliability.py
```

Тестовый runner выполняет один проход, принимает тот же `<dir> <args>` run.sh,
пишет OK/FAIL, лог и JPG-превью в STATE/result/NAME, сливает дубли команд,
не запускает рабочий watcher, не делает pull/push, не читает/меняет штатный
журнал. Failed/interrupted задания не помечаются выполненными.

Рабочий watch_jobs.sh сохраняет штатные пути/возврат в jobs/result и GitHub.
Отметка done теперь пишется после завершения команды: прерывание watcher не
теряет задание. Завершившийся FAIL, как прежде, обработан один раз; для
повтора нужен отдельный актуальный job. Его рабочий запуск по-прежнему запрещён
без команды владельца; будущая очередь проверяется по П63.

`verify_video.py` проверяет реальные потоки, разрешение/FPS/длину, наличие и
громкость/пик звука, декодирование и чёрные интервалы; пишет все обнаруженные
замирания и лист 12 кадров. Замирания требуют оценки по сцене: автоматическая
метрика не отличает паузу чтения от брака перехода. Нужны просмотр листа,
проверка стыков по кадрам и таблица П25. Наличие OK не означает одобрение §12.

Технические сравнения остаются в `experiments/pipeline/out/`. Производственное
готовое после проверки/одобрения — только `VIOLET_READY/<дата>/EPxx`; рабочие
скрипты доставки EP04 не изменены. Прежний `tools/render_local.py`/EP03 —
отдельный legacy-конвейер, новые гарантии кэша относятся к editorial render.py
EP04/EP05 и общему `render_frames.py`.
