// Общие сведения о темах: нужны и главному процессу (размер окна), и интерфейсу.
const THEMES = [
  { id: 'pencil',  name: 'Карандаш', en: 'Pencil',     w: 260, h: 320, hint: 'Рисуйте курсором по листу',   hintEn: 'Doodle on the paper' },
  { id: 'breath',  name: 'Дыхание',  en: 'Breath',     w: 260, h: 260, hint: 'Дышите вместе с лепестками',  hintEn: 'Breathe with the petals' },
  { id: 'sand',    name: 'Песок',    en: 'Sand',       w: 180, h: 344, hint: 'Разгребайте песок курсором',  hintEn: 'Stir the sand' },
  { id: 'water',   name: 'Вода',     en: 'Water',      w: 250, h: 250, hint: 'Качайте воду, роняйте капли', hintEn: 'Make waves, drop drops' },
  { id: 'bubbles', name: 'Пупырка',  en: 'Bubble pop', w: 236, h: 330, hint: 'Щёлкайте пузырьки',           hintEn: 'Pop the bubbles' },
];
const themeName = (t, lang) => (lang === 'ru' ? t.name : t.en);
if (typeof module !== 'undefined') module.exports = { THEMES, themeName };
