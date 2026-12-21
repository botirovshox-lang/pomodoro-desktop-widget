const q = new URLSearchParams(location.search);
for (const k of ['title', 'body']) document.getElementById(k).textContent = q.get(k);
document.getElementById('t').addEventListener('click', () => window.pomo.act('show'));
