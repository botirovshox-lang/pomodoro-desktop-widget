'use strict';
// Режим «на рабочем столе»: окно лежит под обычными окнами, а когда открыт сам рабочий стол
// (Win+D или все окна свёрнуты), поднимается, чтобы его было видно.
let api;
try {
  const koffi = require('koffi'), u = koffi.load('user32.dll');
  api = {
    foreground: u.func('intptr_t __stdcall GetForegroundWindow()'),
    className: u.func('int __stdcall GetClassNameW(intptr_t hwnd, _Out_ uint16_t *buf, int n)'),
    setPos: u.func('bool __stdcall SetWindowPos(intptr_t hwnd, intptr_t after, int x, int y, int cx, int cy, uint32_t flags)'),
  };
} catch (e) { console.error('Режим рабочего стола недоступен:', e.message); }

const BOTTOM = 1, TOPMOST = -1, NOTOPMOST = -2, FLAGS = 0x13; // без смены размера, места и фокуса
const buf = new Uint16Array(64);
const desktopOpen = (own) => {
  const h = api.foreground(); if (!h || h === own) return null; // щёлкнули по самому виджету: ничего не меняем
  return /^(Progman|WorkerW)$/.test(String.fromCharCode(...buf.subarray(0, api.className(h, buf, 64))));
};
let timer = null;
module.exports = (win, on) => {
  clearInterval(timer); timer = null;
  if (!api || !on) return false;
  const hwnd = Number(win.getNativeWindowHandle().readBigInt64LE());
  let up = null;
  const check = () => {
    if (win.isDestroyed()) return clearInterval(timer);
    const open = desktopOpen(hwnd) ?? up ?? false; if (open === up) return; up = open;
    if (open) api.setPos(hwnd, TOPMOST, 0, 0, 0, 0, FLAGS);
    else { api.setPos(hwnd, NOTOPMOST, 0, 0, 0, 0, FLAGS); api.setPos(hwnd, BOTTOM, 0, 0, 0, 0, FLAGS); }
  };
  check(); timer = setInterval(check, 250); return true;
};
