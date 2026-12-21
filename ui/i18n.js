const STR = {
  ru: { focus: 'фокус', paused: 'пауза', short: 'перерыв', long: 'отдых', inhale: 'вдох', exhale: 'выдох',
    bReset: 'Сбросить', bToggle: 'Старт / пауза (пробел)', bSkip: 'Следующий этап', bDesign: 'Другой дизайн', bMenu: 'Меню',
    title: 'Выберите дизайн таймера', placed: 'Виджет «%» уже на экране. Это окно можно закрыть.', tip: 'Нажмите на название, и виджет появится поверх окон.',
    timing: 'Минуты', custom: 'Своё число…', later: 'Текущий этап закончится по-старому, новое число сработает со следующего раза.', range: 'От 1 до 180 минут. Enter — применить.',
    sound: 'Звук', volume: 'Громкость', endFocus: 'Конец фокуса', endBreak: 'Конец перерыва', effects: 'Звуки анимации (пузырьки, капли)',
    mStart: 'Старт', mPause: 'Пауза', mReset: 'Сбросить этап', mToBreak: 'Перейти к перерыву', mToFocus: 'Перейти к фокусу', mDesign: 'Дизайн', mGallery: 'Дизайны и звук…', mSize: 'Размер', small: 'Маленький', normal: 'Обычный', large: 'Большой',
    mFocus: 'Фокус', mShort: 'Перерыв', mLong: 'Отдых после 4 фокусов', min: 'мин', mTop: 'Поверх всех окон', mDesk: 'На рабочем столе, под окнами', mHide: 'Скрыть и работать в фоне', mShow: 'Показать виджет',
    mAutoBreak: 'Перерыв начинать сразу', mAutoFocus: 'Фокус начинать сразу', mLogin: 'Запускать вместе с Windows', mQuit: 'Закрыть Pomodoro', today: 'Сегодня завершено',
    nFocus: 'Фокус завершён', nRound: 'Круг завершён', nBreak: 'Перерыв окончен', nRest: 'Перерыв', nWait: 'Нажмите на время, когда будете готовы.', nHidden: 'Pomodoro работает в фоне', nHiddenBody: 'Вернуть виджет: значок помидора возле часов.' },
  en: { focus: 'focus', paused: 'paused', short: 'break', long: 'rest', inhale: 'inhale', exhale: 'exhale',
    bReset: 'Reset', bToggle: 'Start / pause (space)', bSkip: 'Next stage', bDesign: 'Next design', bMenu: 'Menu',
    title: 'Pick a timer design', placed: 'The %s widget is on your screen. You can close this window.'.replace('%s', '%'), tip: 'Click a name and the widget appears on top of your windows.',
    timing: 'Minutes', custom: 'Custom…', later: 'The current stage keeps its length. The new number applies next time.', range: 'From 1 to 180 minutes. Press Enter to apply.',
    sound: 'Sound', volume: 'Volume', endFocus: 'Focus ends', endBreak: 'Break ends', effects: 'Animation sounds (bubbles, drops)',
    mStart: 'Start', mPause: 'Pause', mReset: 'Reset stage', mToBreak: 'Skip to break', mToFocus: 'Skip to focus', mDesign: 'Design', mGallery: 'Designs and sound…', mSize: 'Size', small: 'Small', normal: 'Normal', large: 'Large',
    mFocus: 'Focus', mShort: 'Break', mLong: 'Rest after 4 focuses', min: 'min', mTop: 'Always on top', mDesk: 'On the desktop, under windows', mHide: 'Hide and run in background', mShow: 'Show widget',
    mAutoBreak: 'Start breaks automatically', mAutoFocus: 'Start focus automatically', mLogin: 'Start with Windows', mQuit: 'Quit Pomodoro', today: 'Completed today',
    nFocus: 'Focus complete', nRound: 'Round complete', nBreak: 'Break is over', nRest: 'Break', nWait: 'Click the time when you are ready.', nHidden: 'Pomodoro is running in background', nHiddenBody: 'Click the tomato icon near the clock to bring it back.' },
};
let LANG = 'ru';
const tr = (k) => STR[LANG][k];
const setLang = (l) => { LANG = STR[l] ? l : 'en'; };
if (typeof module !== 'undefined') module.exports = { STR, tr, setLang };
