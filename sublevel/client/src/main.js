import './style.css';
import { Game } from './game.js';
import { audio } from './engine/audio.js';

const game = new Game(document.getElementById('app'));
game.start();

const start = document.getElementById('start');
const nameEl = document.getElementById('name');
const ownerEl = document.getElementById('ownerkey');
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
