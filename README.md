# Pomodoro Widget: a calming Pomodoro timer for Windows and the web

**[Use it online](https://botirovshox-lang.github.io/pomodoro-desktop-widget/)** · **[Download for Windows](https://github.com/botirovshox-lang/pomodoro-desktop-widget/releases/latest/download/Pomodoro-win-x64.zip)** · [По-русски](#по-русски)

A free, open-source Pomodoro timer with five minimalist animated designs. Run it as a desktop widget on Windows 10 and 11, or open it in any browser.

![Five Pomodoro timer designs: hand-drawn tomato, breathing petals, falling sand, water, bubble pop](docs/demo.gif)

## Designs

| Design | How it shows time | Play with it |
|---|---|---|
| **Pencil** | A hand-drawn tomato is hatched in red pencil | Doodle on the paper, the lines fade |
| **Breath** | A ring closes around the petals | Breathe along: 4 seconds in, 6 seconds out |
| **Sand** | Coloured sand fills the capsule, layer by layer | Stir it with the cursor |
| **Water** | The bowl fills up | Shake the window, drop a drop |
| **Bubble pop** | 25 bubbles press in one by one | Pop them |

## Features

- Focus 25, break 5, a 15-minute rest after four focus sessions. Enter any length from 1 to 180 minutes.
- Always on top, on the desktop under your windows, or hidden and running in the background.
- Six end-of-stage signals with volume control, separate for focus and break.
- Windows notifications, or an own pop-up card when they are turned off. Tray icon, optional start with Windows.
- English and Russian. No account, no ads, no tracking.

## Install

Download the zip, unpack it and run `Pomodoro.exe`. The app is not code-signed, so Windows may show a SmartScreen warning on first launch.

## Controls

| Action | Result |
|---|---|
| Click the time, or press Space | Start or pause |
| Hover | Reset, start, next stage, next design, menu |
| Right-click | All settings |
| 1 to 5, or → | Switch design |
| Mouse wheel before the start | One minute more or less |
| Drag | Move the widget |

## Build from source

```
npm install
npm start           # run the app
npm test            # timer and theme tests
npm run build       # Windows build in dist/
npm run build:web   # static site in dist-web/
```

Plain JavaScript and Canvas, no UI framework. Each design is one file in `ui/themes`. To add yours, create a file there, add a line to `meta.js` and a `<script>` tag to `ui/widget.html`, `ui/gallery.html` and `web/template.html`.

## По-русски

Бесплатный таймер Помодоро с пятью спокойными анимированными дизайнами: рисованный от руки помидор, дыхание, песок, вода и пупырка. Работает как виджет рабочего стола Windows и [онлайн в браузере](https://botirovshox-lang.github.io/pomodoro-desktop-widget/ru/).

- Щелчок по времени или пробел: старт и пауза. Правая кнопка мыши: все настройки.
- Виджет держится поверх окон, лежит на рабочем столе или работает в фоне.
- Своё число минут для фокуса, перерыва и отдыха, от 1 до 180.
- Шесть сигналов и громкость, уведомления Windows, русский и английский язык.

[Скачать для Windows](https://github.com/botirovshox-lang/pomodoro-desktop-widget/releases/latest/download/Pomodoro-win-x64.zip): распакуйте архив и запустите `Pomodoro.exe`.

## License

[MIT](LICENSE). Fonts in `ui/fonts` are under the SIL Open Font License.
