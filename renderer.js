const {ipcRenderer} = require('electron');

document.getElementById('camera-btn').addEventListener('click', () => {
    const reply = ipcRenderer.send('capture-screen');
});