// Собирает статический сайт в dist-web: английская страница в корне, русская в /ru/
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist-web');
const base = process.env.SITE_URL || 'https://botirovshox-lang.github.io/pomodoro-desktop-widget/', repo = 'https://github.com/botirovshox-lang/pomodoro-desktop-widget';
const P = {
  en: { path: '', root: '', other: 'ru/', otherLang: 'ru', otherName: 'Русский',
    title: 'Pomodoro Timer: 5 calming animated designs, free online and for Windows', description: 'Free Pomodoro timer with five minimalist animated designs: hand-drawn tomato, breathing petals, falling sand, water and bubble pop. Use it online or as a Windows desktop widget.',
    keywords: 'pomodoro timer, pomodoro widget, desktop timer, focus timer, study timer, windows widget, minimalist timer, breathing timer, sand timer, online pomodoro',
    h1: 'A Pomodoro timer you can play with', lead: 'Pick a design, press start. Stir the sand, pop the bubbles or breathe with the petals while the time runs.',
    reset: 'Reset', skip: 'Next stage', designs: 'Timer design', timing: 'Minutes', focus: 'Focus', brk: 'Break', rest: 'Rest after 4 focuses',
    getTitle: 'Widget for Windows', getText: 'The same five designs as a small window on your desktop. It stays on top, sits on the desktop, or hides and keeps running in the background. A notification tells you when the stage ends.',
    getButton: 'Download for Windows', getNote: 'Windows 10 and 11, 64-bit. Unzip and run Pomodoro.exe, no installer. The app is not code-signed, so Windows may show a SmartScreen warning on first launch.',
    faqTitle: 'Questions', faq: [['How does the Pomodoro technique work?', 'Work for 25 minutes, rest for 5. After four focus sessions take a longer rest, 15 minutes here. You can change every number.'],
      ['Does it work in a background tab?', 'Yes. The time is counted from the clock, so it stays exact even if the browser slows the tab down.'],
      ['Is it free? Do you collect data?', 'It is free and open source. There is no account, no ads and no tracking. Settings stay in your browser.'],
      ['Can I change the sound?', 'Yes. There are six signals and a volume slider, with separate sounds for the end of focus and the end of a break.']],
    footer: 'Free and open source, MIT license.', source: 'Source code on GitHub' },
  ru: { path: 'ru/', root: '../', other: '../', otherLang: 'en', otherName: 'English',
    title: 'Pomodoro-таймер: 5 спокойных анимированных дизайнов, онлайн и для Windows', description: 'Бесплатный таймер Помодоро с пятью минималистичными дизайнами: рисованный помидор, дыхание, песок, вода и пупырка. Работает онлайн и как виджет рабочего стола Windows.',
    keywords: 'помодоро таймер, таймер помидора, pomodoro онлайн, виджет таймер на рабочий стол, таймер для учёбы, таймер фокуса, таймер концентрации, антистресс таймер',
    h1: 'Помодоро-таймер, с которым можно играть', lead: 'Выберите дизайн и нажмите «Старт». Пока идёт время, разгребайте песок, щёлкайте пузырьки или дышите вместе с лепестками.',
    reset: 'Сбросить', skip: 'Следующий этап', designs: 'Дизайн таймера', timing: 'Минуты', focus: 'Фокус', brk: 'Перерыв', rest: 'Отдых после 4 фокусов',
    getTitle: 'Виджет для Windows', getText: 'Те же пять дизайнов в маленьком окне на рабочем столе. Виджет держится поверх окон, лежит на рабочем столе или прячется и работает в фоне. Об окончании этапа сообщит уведомление.',
    getButton: 'Скачать для Windows', getNote: 'Windows 10 и 11, 64 бита. Распакуйте архив и запустите Pomodoro.exe, установка не нужна. У приложения нет цифровой подписи, поэтому при первом запуске Windows может показать предупреждение SmartScreen.',
    faqTitle: 'Вопросы', faq: [['Как работает техника Помодоро?', 'Работаете 25 минут, отдыхаете 5. После четырёх фокусов отдых длиннее, здесь это 15 минут. Все числа можно поменять.'],
      ['Работает ли таймер в фоновой вкладке?', 'Да. Время считается по часам, поэтому остаётся точным, даже если браузер замедлил вкладку.'],
      ['Это бесплатно? Вы собираете данные?', 'Бесплатно, с открытым кодом. Нет регистрации, рекламы и слежки. Настройки хранятся в вашем браузере.'],
      ['Можно ли сменить звук?', 'Да. Есть шесть сигналов и громкость, для конца фокуса и конца перерыва звук выбирается отдельно.']],
    footer: 'Бесплатно, открытый код, лицензия MIT.', source: 'Исходники на GitHub' },
};
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'ru'), { recursive: true });
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
for (const [lang, p] of Object.entries(P)) {
  const jsonld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Pomodoro Widget', applicationCategory: 'ProductivityApplication', operatingSystem: 'Windows 10, Windows 11, Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, url: base + p.path, image: base + 'og.png', description: p.description, inLanguage: lang },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }]);
  const v = { ...p, lang, base, repo, jsonld, faq: p.faq.map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('') };
  fs.writeFileSync(path.join(out, p.path, 'index.html'), tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in v)) throw new Error('нет строки ' + k); return v[k]; }));
}
fs.cpSync(path.join(root, 'ui'), path.join(out, 'ui'), { recursive: true, filter: (f) => !/(gallery|widget)\.(html|js)$/.test(f) });
for (const [a, b] of [['timer.js', 'timer.js'], ['web/app.js', 'app.js'], ['web/style.css', 'style.css'], ['assets/icon.png', 'icon.png'], ['docs/og.png', 'og.png']]) fs.copyFileSync(path.join(root, a), path.join(out, b));
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`);
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.values(P).map((p) => `<url><loc>${base}${p.path}</loc></url>`).join('')}</urlset>\n`);
fs.writeFileSync(path.join(out, '.nojekyll'), ''); console.log('dist-web готов');
