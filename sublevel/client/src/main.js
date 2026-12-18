import './style.css';
import { Game } from './game.js';
import { audio } from './engine/audio.js';

// Single-file build (npm run build:html): the game server runs inside this page
// for solo play, or connects to an online server if one is entered.
if (import.meta.env.VITE_OFFLINE) window.SUBLEVEL_OFFLINE = true;
const game = new Game(document.getElementById('app'));
const params = new URLSearchParams(location.search);
const wantsLocal = window.SUBLEVEL_OFFLINE && !params.get('server') && !localStorage.getItem('sublevel.server');
(import.meta.env.VITE_OFFLINE && wantsLocal ? import('./offline/localServer.js').then(m => m.startLocalServer()) : Promise.resolve()).then(() => game.start());

const start = document.getElementById('start');
const nameEl = document.getElementById('name');
const ownerEl = document.getElementById('ownerkey');
// server picker (only in the single-file build)
if (window.SUBLEVEL_OFFLINE) {
  const box = document.getElementById('serverbox'), inp = document.getElementById('serverurl'), st = document.getElementById('serverstate');
  box.style.display = '';
  inp.value = localStorage.getItem('sublevel.server') || '';
  st.textContent = inp.value ? 'Online: ' + inp.value : 'Playing offline (solo). Enter a server address to play online with others.';
  document.getElementById('serverset').onclick = () => {
    let v = inp.value.trim();
    if (v && !/^wss?:\/\//.test(v)) v = (v.startsWith('localhost') || /^\d/.test(v) ? 'ws://' : 'wss://') + v.replace(/\/$/, '') + '/ws';
    if (v) localStorage.setItem('sublevel.server', v); else localStorage.removeItem('sublevel.server');
    location.reload();
  };
}
nameEl.value = game.profileName;
nameEl.addEventListener('focus', () => (game.typing = true));
nameEl.addEventListener('blur', () => (game.typing = false));

function applyProfile() {
  const n = nameEl.value.trim().toUpperCase().replace(/[^\w \-]/g, '').slice(0, 16);
  if (n && n !== game.profileName) game.setName(n);
  const k = ownerEl.value.trim();
  if (k) { localStorage.setItem('sublevel.ownerKey', k); game.net.send({ t: 'ownerKey', key: k }); ownerEl.value = ''; }
}
function hideStart() { start.style.display = 'none'; }

document.getElementById('desktop').onclick = () => { applyProfile(); audio.init(); hideStart(); game.input.lock(); };
const vrBtn = document.getElementById('vr');
vrBtn.onclick = async () => {
  applyProfile();
  try { await game.enterVR(); hideStart(); }
  catch (e) { document.getElementById('vrnote').textContent = 'Could not start VR: ' + e.message; }
};
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
  vrBtn.disabled = !ok;
  document.getElementById('vrnote').textContent = ok ? 'Headset detected. Play standing or room-scale; clear some space for your arms.' : 'No VR headset detected - open this page in the Meta Quest Browser to play in VR.';
}).catch(() => { vrBtn.disabled = true; });
else { vrBtn.disabled = true; document.getElementById('vrnote').textContent = 'WebXR unavailable here. On Quest, open this page in the Meta Quest Browser (HTTPS required).'; }

// click the canvas to re-capture the mouse on desktop
game.renderer.domElement.addEventListener('click', () => { if (start.style.display === 'none' && !game.input.xr && !game.menuOpen) game.input.lock(); });
game.renderer.xr.addEventListener('sessionend', () => { start.style.display = ''; });
