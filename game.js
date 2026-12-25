const canvas = document.querySelector('#arena');
const ctx = canvas.getContext('2d');
const restart = document.querySelector('#restart');
const status = document.querySelector('#status');

const ARENA_SIZE = 10;
const SPEED = 8;
const RADIUS = 0.5;
let fighters;
let lastTime = 0;
let animationId;

function randomDirection() {
  const angle = Math.random() * Math.PI * 2;
  return { x: Math.cos(angle) * SPEED, y: Math.sin(angle) * SPEED };
}

function createFighter(x, y, color, label) {
  return { x, y, radius: RADIUS, color, label, ...randomDirection() };
}

function reset() {
  cancelAnimationFrame(animationId);
  fighters = [
    createFighter(2.2, 5, '#45b8ff', 'A'),
    createFighter(7.8, 5, '#ff5874', 'B')
  ];
  lastTime = performance.now();
  status.textContent = '전투 중';
  animationId = requestAnimationFrame(frame);
}

function reflectWalls(f) {
  if (f.x - f.radius < 0) { f.x = f.radius; f.vx = Math.abs(f.vx); }
  if (f.x + f.radius > ARENA_SIZE) { f.x = ARENA_SIZE - f.radius; f.vx = -Math.abs(f.vx); }
  if (f.y - f.radius < 0) { f.y = f.radius; f.vy = Math.abs(f.vy); }
  if (f.y + f.radius > ARENA_SIZE) { f.y = ARENA_SIZE - f.radius; f.vy = -Math.abs(f.vy); }
}

function reflectFighters(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = a.radius + b.radius;
  if (!distance || distance >= minDistance) return;

  const nx = dx / distance, ny = dy / distance;
  const overlap = minDistance - distance;
  a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
  b.x += nx * overlap / 2; b.y += ny * overlap / 2;

  const relative = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (relative <= 0) return;
  a.vx -= relative * nx; a.vy -= relative * ny;
  b.vx += relative * nx; b.vy += relative * ny;
}

function update(dt) {
  for (const f of fighters) {
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    reflectWalls(f);
  }
  reflectFighters(fighters[0], fighters[1]);
  for (const f of fighters) reflectWalls(f);
}

function draw() {
  const scale = canvas.width / ARENA_SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#173b60';
  ctx.lineWidth = 1;
  for (let i = 1; i < ARENA_SIZE; i++) {
    const p = i * scale;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, canvas.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(canvas.width, p); ctx.stroke();
  }

  for (const f of fighters) {
    ctx.beginPath();
    ctx.arc(f.x * scale, f.y * scale, f.radius * scale, 0, Math.PI * 2);
    ctx.fillStyle = f.color;
    ctx.shadowColor = f.color; ctx.shadowBlur = 18;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#07111f';
    ctx.font = 'bold 18px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(f.label, f.x * scale, f.y * scale);
  }
}

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  update(dt);
  draw();
  animationId = requestAnimationFrame(frame);
}

restart.addEventListener('click', reset);
reset();