// Оставляем из языков Chromium только нужные: сборка легче примерно на 40 МБ
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../dist/build/Pomodoro-win32-x64/locales');
for (const f of fs.readdirSync(dir)) if (!/^(en-US|ru)\.pak$/.test(f)) fs.rmSync(path.join(dir, f));
