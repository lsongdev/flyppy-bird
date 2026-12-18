import { WIDTH, HEIGHT, FLOOR, BIRD_X, PIPE_WIDTH, newFlight, step, flap } from './engine.js';

const el = id => document.getElementById(id);
const canvas = el('game'), context = canvas.getContext('2d');
const arena = canvas.closest('.arena'), overlay = el('overlay'), action = el('action'), pause = el('pause');
const scoreEl = el('score'), bestEl = el('best');
const storeKey = 'lsong:flappy:best';
let best = 0;
try { best = Number(localStorage.getItem(storeKey)) || 0; } catch {}
let game = newFlight(), mode = 'ready', last = 0, accumulated = 0, raf = 0;
const fixed = 1 / 120;
const sky = context.createLinearGradient(0, 0, 0, FLOOR);
sky.addColorStop(0, '#3286b8');
sky.addColorStop(.55, '#93ced7');
sky.addColorStop(1, '#ffe6a6');

function paintHUD() {
  scoreEl.textContent = game.score;
  bestEl.textContent = best;
}
function setMode(next) {
  mode = next;
  arena.dataset.state = mode;
  overlay.hidden = mode === 'play';
  pause.disabled = mode !== 'play' && mode !== 'pause';
  pause.firstElementChild.textContent = mode === 'pause' ? '▶' : 'Ⅱ';
  pause.setAttribute('aria-label', mode === 'pause' ? 'Resume' : 'Pause');
  const stateText = {
    ready: ['Ready to fly?', 'Fly through the gaps.', 'Start flight'],
    pause: ['Flight paused', 'Take your time', 'Resume'],
    over: ['Flight over', `Score ${game.score} · Best ${best}`, 'Try again'],
  }[mode];
  if (stateText) {
    el('overlay-title').textContent = stateText[0];
    el('overlay-note').textContent = stateText[1];
    action.textContent = stateText[2];
  }
  last = 0;
  accumulated = 0;
  cancelAnimationFrame(raf);
  raf = 0;
  paintHUD();
  draw();
  if (mode === 'play') raf = requestAnimationFrame(frame);
}
function playInput() {
  if (mode === 'pause') { setMode('play'); return; }
  if (mode !== 'play') {
    game = newFlight();
    setMode('play');
  }
  flap(game);
}
function togglePause() {
  if (mode === 'play') setMode('pause');
  else if (mode === 'pause') setMode('play');
}
function finish() {
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem(storeKey, best); } catch {}
  }
  setMode('over');
}
function ellipse(x, y, rx, ry, fill) {
  context.fillStyle = fill;
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  context.fill();
}
function cloud(x, y, size) {
  const g = context;
  g.save();
  g.translate(x, y); g.scale(size, size);
  g.fillStyle = '#f7f3d9bf';
  g.beginPath();
  g.moveTo(-34, 10);
  g.bezierCurveTo(-36,-4,-24,-7,-15,-4);
  g.bezierCurveTo(-12,-20,5,-22,16,-10);
  g.bezierCurveTo(29,-15,41,-2,41,9);
  g.closePath();
  g.fill();
  g.restore();
}
function landscape() {
  const g = context;
  g.fillStyle = sky;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  ellipse(245, 93, 54, 54, '#fff4c52b');
  ellipse(245, 93, 39, 39, '#ffe7a2');
  for (const [i,y,size] of [[0,80,.9],[1,205,.7],[2,129,1.1],[3,53,.47]]) {
    const x = ((28 + 105 * i - game.distance * (.12 + .025 * i)) % 430 + 430) % 430 - 35;
    cloud(x, y, size);
  }
  for (const [rate, fill, bottom, rise, width] of [[.15,'#77abb0',428,116,123],[.25,'#4d9898',451,72,97]]) {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(-130, FLOOR);
    for (let i=-1; i<6; i++) {
      const x=i*width - game.distance*rate%width;
      g.lineTo(x,bottom);
      g.bezierCurveTo(x+width*.18,bottom-rise*.24,x+width*.26,bottom-rise,x+width*.47,bottom-rise);
      g.bezierCurveTo(x+width*.68,bottom-rise,x+width*.8,bottom-rise*.2,x+width,bottom);
    }
    g.lineTo(550,FLOOR); g.closePath(); g.fill();
  }
  g.fillStyle = '#204c62'; g.fillRect(0,FLOOR,WIDTH,HEIGHT-FLOOR);
  g.fillStyle = '#fff0ba'; g.fillRect(0,FLOOR,WIDTH,3);
  g.fillStyle = '#6ab1a7';
  for (let x = -game.distance % 22; x < WIDTH; x += 22) {
    g.beginPath(); g.moveTo(x,FLOOR+17); g.lineTo(x+7,FLOOR+9);
    g.lineTo(x+14,FLOOR+9); g.lineTo(x+7,FLOOR+17); g.closePath(); g.fill();
  }
}
function obstacle(pipe) {
  const g = context;
  const x = pipe.x, w = PIPE_WIDTH;
  const top = pipe.center - pipe.gap / 2, bottom = pipe.center + pipe.gap / 2;
  // Cap stays inside the same x bounds as collision detection.
  for (const [y, height, cap] of [[0,top,top-16],[bottom,FLOOR-bottom,bottom]]) {
    g.fillStyle = '#1d5365'; g.fillRect(x+4,y,w-8,height);
    g.fillStyle = '#39aa88'; g.fillRect(x+7,y,w-14,height);
    g.fillStyle = '#63c9a0'; g.fillRect(x+11,y,8,height);
    g.fillStyle = '#278778'; g.fillRect(x+w-15,y,8,height);
    g.fillStyle = '#1d5365'; g.beginPath(); g.roundRect(x,cap,w,16,3); g.fill();
    g.fillStyle = '#6fd09e'; g.beginPath(); g.roundRect(x+3,cap+3,w-6,9,2); g.fill();
  }
}
function bird() {
  const g = context;
  const preview = mode === 'ready';
  g.save();
  g.translate(preview ? WIDTH/2 : BIRD_X, preview ? 211 : game.y);
  g.rotate(preview ? -.13 : Math.max(-.35, Math.min(.7, game.vy / 470)));
  if (preview) g.scale(2.05,2.05);
  ellipse(0,1,17,13,'#214259');
  ellipse(0,0,14.5,10.5,'#ffd36f');
  ellipse(-3,-6,8,3,'#ffe993');
  ellipse(-8,3,8,5.5,'#e88843');
  ellipse(-8,2,6.5,4,'#f6ae54');
  ellipse(7,-4,6.7,6.7,'#fff9dc');
  ellipse(10,-4,2.6,3.6,'#223e51');
  ellipse(10,-5,1,1,'#fff');
  g.beginPath(); g.moveTo(12,0); g.lineTo(23,5); g.lineTo(12,8); g.closePath();
  g.fillStyle='#ed9351'; g.fill(); g.strokeStyle='#214259'; g.lineWidth=1.6; g.lineJoin='round'; g.stroke();
  g.restore();
}
function draw() { landscape(); game.pipes.forEach(obstacle); bird(); }
function frame(now) {
  if (mode === 'play' && last) {
    accumulated += Math.min(.07, (now - last) / 1000);
    const prevScore = game.score;
    while (mode === 'play' && accumulated >= fixed) {
      step(game, fixed);
      accumulated -= fixed;
      if (game.over) finish();
    }
    if (prevScore !== game.score) paintHUD();
  }
  last = now;
  if (mode === 'play') {
    draw();
    raf = requestAnimationFrame(frame);
  }
}
action.addEventListener('click', playInput);
pause.addEventListener('click', togglePause);
arena.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' && event.isPrimary && event.button === 0 && !event.target.closest('button')) playInput();
});
// Safari can interpret rapid uncancelled taps as a zoom gesture. Consume real
// single-finger touch starts on the playfield, not on controls or the page.
arena.addEventListener('touchstart', event => {
  if (event.touches.length !== 1 || event.target.closest('button')) return;
  if (event.cancelable) event.preventDefault();
  playInput();
}, { passive: false });
window.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
  if (['Space', 'ArrowUp'].includes(event.code) && !event.target.closest?.('button')) {
    event.preventDefault();
    playInput();
  } else if (['KeyP', 'Escape'].includes(event.code)) togglePause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') setMode('pause');
});
setMode('ready');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
