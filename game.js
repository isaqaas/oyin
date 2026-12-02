const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startBtn = document.getElementById("start-btn");

const BEST_KEY = "neon_dodge_best_score";
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
bestScoreEl.textContent = bestScore;

const player = {
  x: canvas.width / 2,
  y: canvas.height - 64,
  radius: 16,
  speed: 380,
};

let obstacles = [];
let score = 0;
let elapsed = 0;
let spawnTimer = 0;
let isRunning = false;
let lastTime = 0;

const keys = { left: false, right: false };

function resetGame() {
  player.x = canvas.width / 2;
  obstacles = [];
  score = 0;
  elapsed = 0;
  spawnTimer = 0;
  scoreEl.textContent = "0";
}

function startGame() {
  resetGame();
  isRunning = true;
  overlay.classList.add("hidden");
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function gameOver() {
  isRunning = false;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_KEY, String(bestScore));
    bestScoreEl.textContent = bestScore;
  }
  overlayTitle.textContent = "Игра окончена";
  overlayText.innerHTML = `Ваш счёт: <strong>${score}</strong><br />Рекорд: <strong>${bestScore}</strong>`;
  startBtn.textContent = "Сыграть ещё";
  overlay.classList.remove("hidden");
}

function spawnObstacle() {
  const minWidth = 36;
  const maxWidth = 110;
  const width = minWidth + Math.random() * (maxWidth - minWidth);
  const height = 22;
  const x = Math.random() * (canvas.width - width);
  const difficulty = 1 + elapsed * 0.045;
  const speed = (170 + Math.random() * 90) * difficulty;

  obstacles.push({ x, y: -height, width, height, speed });
}

function rectsCollideCircle(rx, ry, rw, rh, cx, cy, cr) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function update(dt) {
  elapsed += dt;
  score = Math.floor(elapsed * 15);
  scoreEl.textContent = score;

  let moveDir = 0;
  if (keys.left) moveDir -= 1;
  if (keys.right) moveDir += 1;

  player.x += moveDir * player.speed * dt;
  player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));

  const spawnInterval = Math.max(0.26, 0.85 - elapsed * 0.015);
  spawnTimer += dt;
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0;
    spawnObstacle();
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.y += obs.speed * dt;

    if (rectsCollideCircle(obs.x, obs.y, obs.width, obs.height, player.x, player.y, player.radius)) {
      gameOver();
      return;
    }

    if (obs.y > canvas.height + obs.height) {
      obstacles.splice(i, 1);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Лёгкая сетка фона
  ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Игрок
  ctx.save();
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Препятствия
  ctx.save();
  ctx.shadowColor = "#fb7185";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#fb7185";
  for (const obs of obstacles) {
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 6);
    ctx.fill();
  }
  ctx.restore();
}

function loop(now) {
  if (!isRunning) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  draw();

  if (isRunning) {
    requestAnimationFrame(loop);
  }
}

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
});

canvas.addEventListener("pointermove", (e) => {
  if (!isRunning) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const pointerX = (e.clientX - rect.left) * scaleX;
  player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, pointerX));
});

startBtn.addEventListener("click", startGame);
draw();