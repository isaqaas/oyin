// --- Встроенный просмотрщик проектов друзей (страница никуда не уходит) ---
const embedBox = document.getElementById("embed-box");
const embedTitle = document.getElementById("embed-title");
const embedExternal = document.getElementById("embed-external");
const friendFrame = document.getElementById("friend-frame");
const closeEmbedBtn = document.getElementById("close-embed");
const friendCards = document.querySelectorAll(".right-column .card");

friendCards.forEach((card) => {
  const btn = card.querySelector(".open-friend");
  btn.addEventListener("click", () => {
    const url = card.dataset.url;
    const name = card.dataset.name;

    friendCards.forEach((c) => c.classList.remove("active"));
    card.classList.add("active");

    embedTitle.textContent = name;
    embedExternal.href = url;
    friendFrame.src = url;
    embedBox.classList.remove("hidden");
  });
});

closeEmbedBtn.addEventListener("click", () => {
  embedBox.classList.add("hidden");
  friendFrame.src = "";
  friendCards.forEach((c) => c.classList.remove("active"));
});

// --- Игра «Неоновый перехват» ---
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const comboEl = document.getElementById("combo");
const bestScoreEl = document.getElementById("best-score");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startBtn = document.getElementById("start-btn");

const BEST_KEY = "neon_catch_best_score";
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
bestScoreEl.textContent = bestScore;

const player = {
  x: canvas.width / 2,
  y: canvas.height - 80,
  radius: 15,
  speed: 390,
  targetX: null,
  targetY: null,
};

let enemies = [];
let orbs = [];
let particles = [];
let score = 0;
let combo = 1;
let comboTimer = 0;
let elapsed = 0;
let enemyTimer = 0;
let orbTimer = 0;
let isRunning = false;
let lastTime = 0;

const keys = { left: false, right: false, up: false, down: false };

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 60 + Math.random() * 140;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.2,
      color,
    });
  }
}

function resetGame() {
  player.x = canvas.width / 2;
  player.y = canvas.height - 80;
  player.targetX = null;
  player.targetY = null;
  enemies = [];
  orbs = [];
  particles = [];
  score = 0;
  combo = 1;
  comboTimer = 0;
  elapsed = 0;
  enemyTimer = 0;
  orbTimer = 0;
  scoreEl.textContent = "0";
  comboEl.textContent = "x1";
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
  spawnParticles(player.x, player.y, "#38bdf8", 22);
  draw();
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

function spawnEnemy() {
  const size = 24 + Math.random() * 34;
  const x = Math.random() * (canvas.width - size);
  const speedScale = 1 + elapsed * 0.04;
  const speed = (155 + Math.random() * 95) * speedScale;
  enemies.push({ x, y: -size, size, speed });
}

function spawnOrb() {
  const radius = 10;
  const x = radius + 16 + Math.random() * (canvas.width - (radius + 16) * 2);
  const speed = 130 + Math.random() * 65;
  orbs.push({ x, y: -radius, radius, speed });
}

function circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function circlesHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

function update(dt) {
  elapsed += dt;

  if (combo > 1) {
    comboTimer -= dt;
    if (comboTimer <= 0) {
      combo = 1;
      comboEl.textContent = "x1";
    }
  }

  let dx = 0;
  let dy = 0;
  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;
  if (keys.up) dy -= 1;
  if (keys.down) dy += 1;

  if (dx !== 0 || dy !== 0) {
    player.targetX = null;
    player.targetY = null;
    const len = Math.hypot(dx, dy);
    player.x += (dx / len) * player.speed * dt;
    player.y += (dy / len) * player.speed * dt;
  } else if (player.targetX !== null && player.targetY !== null) {
    player.x += (player.targetX - player.x) * Math.min(1, dt * 16);
    player.y += (player.targetY - player.y) * Math.min(1, dt * 16);
  }

  player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));

  enemyTimer += dt;
  const enemyInterval = Math.max(0.28, 0.85 - elapsed * 0.015);
  if (enemyTimer >= enemyInterval) {
    enemyTimer = 0;
    spawnEnemy();
  }

  orbTimer += dt;
  if (orbTimer >= 1.1) {
    orbTimer = 0;
    spawnOrb();
  }

  for (let i = orbs.length - 1; i >= 0; i--) {
    const orb = orbs[i];
    orb.y += orb.speed * dt;

    if (circlesHit(player.x, player.y, player.radius, orb.x, orb.y, orb.radius)) {
      score += 25 * combo;
      combo = Math.min(8, combo + 1);
      comboTimer = 3.2;
      scoreEl.textContent = score;
      comboEl.textContent = `x${combo}`;
      spawnParticles(orb.x, orb.y, "#facc15", 10);
      orbs.splice(i, 1);
      continue;
    }

    if (orb.y > canvas.height + orb.radius) {
      orbs.splice(i, 1);
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const en = enemies[i];
    en.y += en.speed * dt;

    if (circleRectHit(player.x, player.y, player.radius - 2, en.x, en.y, en.size, en.size)) {
      gameOver();
      return;
    }

    if (en.y > canvas.height + en.size) {
      score += 5 * combo;
      scoreEl.textContent = score;
      enemies.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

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

  ctx.save();
  ctx.shadowColor = "#facc15";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#facc15";
  for (const orb of orbs) {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "#fb7185";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#fb7185";
  for (const en of enemies) {
    ctx.beginPath();
    ctx.roundRect(en.x, en.y, en.size, en.size, 6);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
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
  const k = e.key.toLowerCase();
  if (e.key === "ArrowLeft" || k === "a" || k === "ф") keys.left = true;
  if (e.key === "ArrowRight" || k === "d" || k === "в") keys.right = true;
  if (e.key === "ArrowUp" || k === "w" || k === "ц") keys.up = true;
  if (e.key === "ArrowDown" || k === "s" || k === "ы") keys.down = true;
});

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (e.key === "ArrowLeft" || k === "a" || k === "ф") keys.left = false;
  if (e.key === "ArrowRight" || k === "d" || k === "в") keys.right = false;
  if (e.key === "ArrowUp" || k === "w" || k === "ц") keys.up = false;
  if (e.key === "ArrowDown" || k === "s" || k === "ы") keys.down = false;
});

canvas.addEventListener("pointermove", (e) => {
  if (!isRunning) return;
  const rect = canvas.getBoundingClientRect();
  player.targetX = ((e.clientX - rect.left) / rect.width) * canvas.width;
  player.targetY = ((e.clientY - rect.top) / rect.height) * canvas.height;
});

startBtn.addEventListener("click", startGame);
draw();
