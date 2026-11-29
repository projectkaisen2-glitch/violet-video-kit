# Зависимости и права (проверено 29.11.2026)

Версии npm получены из официального registry.npmjs.org, целостность закреплена
package-lock.json. Python — официальные PyPI-пакеты с полным списком версий в
requirements-render.lock. Системные пакеты Arch не устанавливались/не менялись.

| Компонент | Версия | Условия / источник |
|---|---|---|
| GSAP | 3.15.1 | Standard No Charge License, https://gsap.com/standard-license/ ; это не MIT. Кодовый HTML/JS-конвейер не является визуальным no-code конструктором анимаций, запрещённым этой лицензией. Не использовать интеграцию для такого конструктора без отдельной проверки условий. |
| Shiki | 4.6.0 | MIT, https://github.com/shikijs/shiki ; копия LICENSE в docs/licenses |
| Lottie Web | 5.13.0 | MIT, https://github.com/airbnb/lottie-web ; копия LICENSE в docs/licenses |
| asciinema CLI | 2.4.0 | GPLv3, https://github.com/asciinema/asciinema ; отдельный неизменённый CLI, запись локальная, без upload/auth; текст в docs/licenses |
| pyte | 0.8.2 | LGPLv3, https://github.com/selectel/pyte ; неизменённая отдельная Python-библиотека, текст в docs/licenses |
| Playwright | 1.56.0 | Apache-2.0, https://github.com/microsoft/playwright-python |
| NumPy | 2.5.4 | BSD-3-Clause и включённые notices, https://numpy.org/ |
| OpenCV Python headless | 5.0.0.93 | Apache-2.0 и bundled third-party notices, https://github.com/opencv/opencv-python |

При передаче установленных библиотек сохранять их notices и соответствующие
GPL/LGPL-условия. В Git отправляются lockfiles и наш код, node_modules/venv
не включаются. Пакетный audit npm при установке: 0 известных уязвимостей.

Авторская Lottie `experiments/pipeline/authored-lottie.json` создана в этой
задаче для проекта, состоит только из геометрии; сторонних графических,
шрифтовых или растровых ресурсов внутри нет. Её можно использовать в VIOLET.
Это технический тест слоя, не утверждённое художественное решение.

Звук: источники, авторы, лицензии, URL и хэши оригиналов находятся в
`experiments/pipeline/audio-sources.json`. Клавиатура Anonimski и мышь
Darklanlan — реальные записи под CC0-1.0 из Wikimedia Commons. Elementary
Scott Buckley — музыка CC BY 4.0 с обязательным кредитом в описании видео.
Оригиналы скачаны без изменений в ignored work/audio-assets. Для публичного
пакета согласовать кредит с П64; эти технические материалы пока не публикуются.
Никаких синтезированных эффектов и скачанных чужих Lottie не использовано.
Kokoro не переустанавливался, его модель/голос не распространяются этой веткой.
