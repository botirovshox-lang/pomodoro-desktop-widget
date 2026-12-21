const { contextBridge, ipcRenderer: ipc } = require('electron');
contextBridge.exposeInMainWorld('pomo', {
  act: (n) => ipc.send('act', n), pick: (id) => ipc.send('pick', id), hit: (on) => ipc.send('hit', on), set: (p) => ipc.send('set', p), drag: (s) => ipc.send('drag', s), ready: () => ipc.send('ready'),
  onState: (f) => ipc.on('state', (e, s) => f(s)), onFinished: (f) => ipc.on('finished', (e, p) => f(p)), onEdit: (f) => ipc.on('edit', (e, k) => f(k)), onPrefs: (f) => ipc.on('prefs', (e, p) => f(p)),
});
