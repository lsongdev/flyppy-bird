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
sky.addColorStop(0, '#7fbbb1');
sky.addColorStop(.63, '#b2d7c1');
sky.addColorStop(1, '#f4d7a5');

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
    ready: ['Ready to fly?', 'Tap the sky or press Space', 'Start flight'],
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
function landscape() {
  const g = context;
  g.fillStyle = sky;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  ellipse(234, 85, 35, 35, '#ffe0a7');
  for (const [i, y, width] of [[0, 98, 48], [1, 147, 32], [2, 195, 44], [3, 63, 37]]) {
    const x = ((28 + 98 * i - game.distance * (.12 + .025 * i)) % 430 + 430) % 430 - 44;
    ellipse(x, y, width, 10, '#fff6dd95');
    ellipse(x + 10, y - 6, width * .45, 13, '#fff4ddaa');
  }
  for (const [k, fill, y] of [[.17,'#568f8580',394],[.29,'#39776e',438]]) {
    g.fillStyle = fill;
    for (let i = -1; i < 4; i++) {
      const x = i * 116 - ((game.distance * k) % 116);
      g.beginPath();
      g.moveTo(x-14, FLOOR);
      g.bezierCurveTo(x+28,y-80,x+43,y-72,x+85,y-15);
      g.quadraticCurveTo(x+112,y+22,x+143,FLOOR);
      g.closePath();
      g.fill();
    }
  }
  g.fillStyle = '#2e5b56'; g.fillRect(0, FLOOR, WIDTH, HEIGHT-FLOOR);
  g.fillStyle = '#fff2bd'; g.fillRect(0, FLOOR, WIDTH, 3);
  g.fillStyle = '#e6af6e';
  for (let x = -game.distance % 22; x < WIDTH; x += 22) g.fillRect(x,FLOOR+12,10,3);
}
function obstacle(pipe) {
  const g = context;
  const top = pipe.center - pipe.gap / 2, bottom = pipe.center + pipe.gap / 2;
  const x = pipe.x, w = PIPE_WIDTH;
  for (const [y, height, cap] of [[0, top, top-14],[bottom,FLOOR-bottom,bottom]]) {
    g.fillStyle = '#27695f'; g.fillRect(x,y,w,height);
    g.fillStyle = '#80b78c'; g.fillRect(x+5,y,w-10,height);
    g.fillStyle = '#a2c99b'; g.fillRect(x+10,y,7,height);
    g.fillStyle = '#27695f'; g.fillRect(x,cap,w,14);
    g.fillStyle = '#a2c99b'; g.fillRect(x+3,cap+3,w-6,8);
  }
}
function bird() {
  const g = context;
  g.save();
  g.translate(BIRD_X, game.y);
  g.rotate(Math.max(-.35, Math.min(.7, game.vy / 470)));
  ellipse(0, 1, 16, 13, '#78412e');
  ellipse(0, 0, 14, 11, '#ffd575');
  ellipse(-7, 3, 8, 5, '#f5a257');
  ellipse(7, -4, 6, 6, '#fff9db');
  ellipse(9, -4, 2.4, 3, '#243d47');
  g.beginPath(); g.moveTo(11,0); g.lineTo(23,5); g.lineTo(11,8); g.closePath(); g.fillStyle='#e9874c'; g.fill();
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
  if (event.isPrimary && event.button === 0 && !event.target.closest('button')) playInput();
});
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
