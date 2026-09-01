const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const messageEl = document.getElementById('message');

const GAME_WIDTH = 320;
const GAME_HEIGHT = 480;
const GRAVITY = 0.25;
const FLAP_STRENGTH = -4.6;
const PIPE_SPEED = 2;
const PIPE_SPAWN = 100;
const PIPE_GAP = 100;
const PIPE_WIDTH = 52;
const PIPE_CAP_HEIGHT = 24;
const BIRD_SIZE = 24;
const GROUND_HEIGHT = 20;

let bird = { x: 50, y: 200, vy: 0, width: BIRD_SIZE, height: BIRD_SIZE };
let pipes = [];
let score = 0;
let best = 0;
let frames = 0;
let gameState = 'start'; // start, playing, gameover
let rafId;

function resetGame() {
  bird = { x: 50, y: GAME_HEIGHT / 2 - 40, vy: 0, width: BIRD_SIZE, height: BIRD_SIZE };
  pipes = [];
  score = 0;
  frames = 0;
  scoreEl.textContent = score;
  gameState = 'playing';
  messageEl.classList.remove('visible');
  messageEl.textContent = 'Game Over\nTap or press Space to restart';
}

function flap() {
  if (gameState === 'start') {
    resetGame();
    return;
  }
  if (gameState === 'gameover') {
    resetGame();
    return;
  }
  bird.vy = FLAP_STRENGTH;
}

function spawnPipe() {
  const minTop = 40;
  const maxTop = GAME_HEIGHT - GROUND_HEIGHT - PIPE_GAP - minTop;
  const topHeight = Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;
  pipes.push({
    x: GAME_WIDTH,
    topHeight,
    passed: false
  });
}

function update() {
  if (gameState !== 'playing') return;

  frames++;

  bird.vy += GRAVITY;
  bird.y += bird.vy;

  // Floor/ceiling collision
  if (bird.y + bird.height >= GAME_HEIGHT - GROUND_HEIGHT || bird.y <= 0) {
    gameOver();
    return;
  }

  // Pipes
  if (frames % PIPE_SPAWN === 0) {
    spawnPipe();
  }

  for (let i = 0; i < pipes.length; i++) {
    const p = pipes[i];
    p.x -= PIPE_SPEED;

    // Collision with top pipe
    if (
      bird.x < p.x + PIPE_WIDTH &&
      bird.x + bird.width > p.x &&
      bird.y < p.topHeight
    ) {
      gameOver();
      return;
    }

    // Collision with bottom pipe
    if (
      bird.x < p.x + PIPE_WIDTH &&
      bird.x + bird.width > p.x &&
      bird.y + bird.height > p.topHeight + PIPE_GAP
    ) {
      gameOver();
      return;
    }

    // Score
    if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
      p.passed = true;
      score++;
      scoreEl.textContent = score;
    }
  }

  // Remove off-screen pipes
  pipes = pipes.filter(p => p.x + PIPE_WIDTH > -10);
}

function gameOver() {
  gameState = 'gameover';
  if (score > best) best = score;
  messageEl.innerHTML = `Game Over<br>Score: ${score} &nbsp; Best: ${best}<br><small>Tap or press Space to restart</small>`;
  messageEl.classList.add('visible');
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
  const angle = Math.min(Math.max(bird.vy * 0.08, -0.5), 0.8);
  ctx.rotate(angle);

  // Body
  ctx.fillStyle = '#f7dc6f';
  ctx.beginPath();
  ctx.ellipse(0, 0, bird.width / 2, bird.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b7950b';
  ctx.stroke();

  // Eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(5, -6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(7, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = '#e67e22';
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.lineTo(18, 6);
  ctx.lineTo(8, 10);
  ctx.closePath();
  ctx.fill();

  // Wing
  ctx.fillStyle = '#f1c40f';
  ctx.beginPath();
  ctx.ellipse(-4, 4, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawPipe(p) {
  const topHeight = p.topHeight;
  const bottomY = topHeight + PIPE_GAP;

  const gradientTop = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
  gradientTop.addColorStop(0, '#73bf2e');
  gradientTop.addColorStop(0.5, '#a0de6e');
  gradientTop.addColorStop(1, '#559121');

  const gradientBottom = ctx.createLinearGradient(p.x, bottomY, p.x + PIPE_WIDTH, bottomY);
  gradientBottom.addColorStop(0, '#73bf2e');
  gradientBottom.addColorStop(0.5, '#a0de6e');
  gradientBottom.addColorStop(1, '#559121');

  // Top pipe
  ctx.fillStyle = gradientTop;
  ctx.fillRect(p.x, 0, PIPE_WIDTH, topHeight);
  ctx.strokeStyle = '#3e7213';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x, 0, PIPE_WIDTH, topHeight);

  // Top cap
  ctx.fillStyle = gradientTop;
  ctx.fillRect(p.x - 2, topHeight - PIPE_CAP_HEIGHT, PIPE_WIDTH + 4, PIPE_CAP_HEIGHT);
  ctx.strokeRect(p.x - 2, topHeight - PIPE_CAP_HEIGHT, PIPE_WIDTH + 4, PIPE_CAP_HEIGHT);

  // Bottom pipe
  ctx.fillStyle = gradientBottom;
  ctx.fillRect(p.x, bottomY, PIPE_WIDTH, GAME_HEIGHT - GROUND_HEIGHT - bottomY);
  ctx.strokeRect(p.x, bottomY, PIPE_WIDTH, GAME_HEIGHT - GROUND_HEIGHT - bottomY);

  // Bottom cap
  ctx.fillStyle = gradientBottom;
  ctx.fillRect(p.x - 2, bottomY, PIPE_WIDTH + 4, PIPE_CAP_HEIGHT);
  ctx.strokeRect(p.x - 2, bottomY, PIPE_WIDTH + 4, PIPE_CAP_HEIGHT);
}

function drawBackground() {
  // Sky
  const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  gradient.addColorStop(0, '#70c5ce');
  gradient.addColorStop(1, '#9ad8de');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  drawCloud(40, 60, 0.8);
  drawCloud(180, 90, 0.6);
  drawCloud(260, 40, 0.5);

  // Ground
  ctx.fillStyle = '#ded895';
  ctx.fillRect(0, GAME_HEIGHT - GROUND_HEIGHT, GAME_WIDTH, GROUND_HEIGHT);
  ctx.strokeStyle = '#cbb968';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GAME_HEIGHT - GROUND_HEIGHT);
  ctx.lineTo(GAME_WIDTH, GAME_HEIGHT - GROUND_HEIGHT);
  ctx.stroke();
}

function drawCloud(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.arc(20, -5, 20, 0, Math.PI * 2);
  ctx.arc(45, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function draw() {
  drawBackground();
  pipes.forEach(drawPipe);
  drawBird();
}

function loop() {
  update();
  draw();
  rafId = requestAnimationFrame(loop);
}

function handleInput(e) {
  if (e.type === 'keydown' && e.code !== 'Space') return;
  if (e.type === 'keydown') e.preventDefault();
  flap();
}

window.addEventListener('keydown', handleInput);
canvas.addEventListener('pointerdown', handleInput);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flap(); }, { passive: false });

loop();
