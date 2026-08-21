const CONFIG = window.DODGE_RUSH_CONFIG || {};
const SUPABASE_KEY = CONFIG.supabasePublishableKey || CONFIG.supabaseAnonKey || '';
const SUPABASE_ENABLED = Boolean(CONFIG.supabaseUrl && SUPABASE_KEY);

const DEMO_SCORES = [
  { name: 'Ghost', score: 8420 },
  { name: 'Nova', score: 6955 },
  { name: 'Dash', score: 6240 },
  { name: 'Orbit', score: 5785 },
  { name: 'Pixel', score: 5120 }
];

const CHARACTERS = {
  rocket: { name: 'Rocket', emoji: '🚀', rotate: -0.18 },
  alien: { name: 'Alien', emoji: '👾', rotate: 0 },
  robot: { name: 'Robot', emoji: '🤖', rotate: 0 },
  ufo: { name: 'UFO', emoji: '🛸', rotate: 0 }
};

const LEVEL_THEMES = [
  { bg1:'#070a10', bg2:'#0d1526', grid:'rgba(124,92,255,.08)', obstacle:'#ff476f', glow:'#ff476f' },
  { bg1:'#07131d', bg2:'#0a2030', grid:'rgba(44,190,255,.09)', obstacle:'#27c2ff', glow:'#27c2ff' },
  { bg1:'#140c22', bg2:'#25113d', grid:'rgba(192,132,252,.10)', obstacle:'#b45cff', glow:'#c084fc' },
  { bg1:'#071a16', bg2:'#0b2c24', grid:'rgba(52,211,153,.09)', obstacle:'#20d69a', glow:'#34d399' },
  { bg1:'#1c1306', bg2:'#342107', grid:'rgba(251,191,36,.10)', obstacle:'#ffb020', glow:'#fbbf24' },
  { bg1:'#1d080c', bg2:'#350d15', grid:'rgba(251,113,133,.10)', obstacle:'#ff3d67', glow:'#fb7185' }
];

let leaderboard = [...DEMO_SCORES];
let selectedMode = 'classic';
let selectedCharacter = 'rocket';
let personalBest = 0;
let currentFinalScore = 0;

const screens = {
  menu: document.querySelector('#menu-screen'),
  game: document.querySelector('#game-screen'),
  mode: document.querySelector('#mode-screen'),
  character: document.querySelector('#character-screen')
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => el.classList.toggle('active', key === name));
  document.body.classList.toggle('game-active', name === 'game');
  if (name === 'menu') renderLeaderboard();
}

async function loadLeaderboard() {
  if (!SUPABASE_ENABLED) {
    leaderboard = [...DEMO_SCORES];
    renderLeaderboard();
    return;
  }
  try {
    const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/scores?select=id,name,score&order=score.desc,created_at.asc,id.asc&limit=5`, {
      headers: { apikey: SUPABASE_KEY }
    });
    if (!res.ok) throw new Error('Leaderboard request failed');
    leaderboard = await res.json();
  } catch (err) {
    console.warn('Using demo leaderboard:', err);
    leaderboard = [...DEMO_SCORES];
  }
  renderLeaderboard();
}

function renderLeaderboard() {
  leaderboard = [...leaderboard].sort((a,b) => Number(b.score) - Number(a.score)).slice(0,5);
  const box = document.querySelector('#leaderboard');
  if (!leaderboard.length) {
    box.innerHTML = '<div class="leader-row"><span class="leader-name">No scores yet — be the first.</span></div>';
    return;
  }
  box.innerHTML = leaderboard.map((row, i) => `
    <div class="leader-row">
      <span class="rank">#${i + 1}</span>
      <span class="leader-name">${escapeHtml(row.name)}</span>
      <span class="leader-score">${Number(row.score).toLocaleString()}</span>
    </div>`).join('');
}

function refreshSelections() {
  const character = CHARACTERS[selectedCharacter];
  document.querySelector('#mode-badge').textContent = 'Hardcore · Classic';
  document.querySelector('#game-mode-label').textContent = 'Hardcore · Classic';
  document.querySelector('#character-badge').textContent = `${character.emoji} ${character.name}`;
  document.querySelectorAll('.mode-option').forEach(el => el.classList.add('selected'));
  document.querySelectorAll('.character-option').forEach(el => el.classList.toggle('selected', el.dataset.character === selectedCharacter));
}

document.querySelector('#modes-btn').addEventListener('click', () => showScreen('mode'));
document.querySelector('#character-btn').addEventListener('click', () => showScreen('character'));
document.querySelector('#mode-back-btn').addEventListener('click', () => showScreen('menu'));
document.querySelector('#character-back-btn').addEventListener('click', () => showScreen('menu'));
document.querySelectorAll('.mode-option').forEach(el => el.addEventListener('click', () => showScreen('menu')));
document.querySelectorAll('.character-option').forEach(el => el.addEventListener('click', () => {
  selectedCharacter = el.dataset.character;
  refreshSelections();
  showScreen('menu');
}));

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const levelEl = document.querySelector('#level');
const orbCountEl = document.querySelector('#orb-count');
const pauseBtn = document.querySelector('#pause-btn');
const countdownOverlay = document.querySelector('#countdown-overlay');
const countdownText = document.querySelector('#countdown-text');
const pauseOverlay = document.querySelector('#pause-overlay');
const gameOverOverlay = document.querySelector('#game-over-overlay');
const submitOverlay = document.querySelector('#submit-overlay');
const resultOverlay = document.querySelector('#result-overlay');
const playerName = document.querySelector('#player-name');
const charCount = document.querySelector('#char-count');
const nameMessage = document.querySelector('#name-message');
const eventBanner = document.querySelector('#event-banner');
const fireBtn = document.querySelector('#fire-btn');
const fireStatus = document.querySelector('#fire-status');
const joystick = document.querySelector('#joystick');
const joystickKnob = document.querySelector('#joystick-knob');

let running = false;
let paused = false;
let countdownActive = false;
let animationId = null;
let countdownTimer = null;
let lastTime = 0;
let elapsed = 0;
let score = 0;
let level = 1;
let spawnTimer = 0;
let orbTimer = 0;
let streak = 0;
let orbPowerCount = 0;
let shieldTimer = 0;
let storedFire = false;
let fireballs = [];
let obstacles = [];
let orbs = [];
let particles = [];
let eventTimer = 0;
let nextEventAt = 7;
let eventBannerTimer = null;
const keys = new Set();
const player = { x: 88, y: 255, w: 34, h: 34, speed: 340 };
const touchMove = { x: 0, y: 0 };
let joystickPointerId = null;

// One mode for V1. Faster start, but levels are deliberately slower.
const GAME = {
  baseSpeed: 255,
  spawnBase: 0.70,
  minimumGap: 0.30,
  scoreMult: 1.15,
  levelDuration: 35,
  orbEvery: 4.1,
  driftChance: 0.26
};

function resetRun() {
  player.x = 88;
  player.y = canvas.height / 2 - player.h / 2;
  elapsed = 0; score = 0; level = 1; spawnTimer = 0; orbTimer = 0; streak = 0; orbPowerCount = 0; shieldTimer = 0; storedFire = false;
  eventTimer = 0; nextEventAt = 7 + Math.random() * 2;
  obstacles = []; orbs = []; particles = []; fireballs = [];
  if (eventBannerTimer) clearTimeout(eventBannerTimer);
  eventBannerTimer = null;
  eventBanner.classList.add('hidden');
  scoreEl.textContent = '0';
  bestEl.textContent = personalBest.toLocaleString();
  levelEl.textContent = '1';
  if (orbCountEl) orbCountEl.textContent = '0/10';
  updateFireButton();
  resetJoystick();
  gameOverOverlay.classList.add('hidden');
  submitOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  draw(performance.now());
}

function stopRun() {
  running = false; paused = false; countdownActive = false;
  if (animationId) cancelAnimationFrame(animationId);
  if (countdownTimer) clearInterval(countdownTimer);
  animationId = null; countdownTimer = null;
  pauseBtn.disabled = true;
  pauseBtn.textContent = 'PAUSE';
  countdownOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  eventBanner.classList.add('hidden');
  if (eventBannerTimer) clearTimeout(eventBannerTimer);
  eventBannerTimer = null;
  resetJoystick();
}

function startRun() {
  stopRun();
  resetRun();
  showScreen('game');
  countdownActive = true;
  countdownOverlay.classList.remove('hidden');
  const seq = ['3','2','1','GO!'];
  let i = 0;
  countdownText.textContent = seq[i];
  countdownTimer = setInterval(() => {
    i += 1;
    if (i >= seq.length) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      countdownOverlay.classList.add('hidden');
      countdownActive = false;
      running = true;
      pauseBtn.disabled = false;
      lastTime = performance.now();
      animationId = requestAnimationFrame(loop);
      return;
    }
    countdownText.textContent = seq[i];
  }, 500);
}

function togglePause(force) {
  if (!running || countdownActive) return;
  paused = typeof force === 'boolean' ? force : !paused;
  pauseOverlay.classList.toggle('hidden', !paused);
  pauseBtn.textContent = paused ? 'RESUME' : 'PAUSE';
  if (!paused) lastTime = performance.now();
}

function spawnObstacle() {
  const tall = Math.random() > .70;
  const w = tall ? 26 + Math.random() * 25 : 24 + Math.random() * 38;
  const h = tall ? 82 + Math.random() * 115 : w;
  obstacles.push({
    x: canvas.width + w,
    y: Math.random() * Math.max(1, canvas.height - h),
    w, h,
    speed: GAME.baseSpeed + (level <= 2 ? (level - 1) * 20 : 20 + (level - 2) * 32) + Math.random() * 85,
    drift: level >= 3 && Math.random() < GAME.driftChance ? (Math.random() - .5) * 75 : 0
  });
}

function showEventBanner(text) {
  eventBanner.textContent = text;
  eventBanner.classList.remove('hidden');
  if (eventBannerTimer) clearTimeout(eventBannerTimer);
  eventBannerTimer = setTimeout(() => eventBanner.classList.add('hidden'), 1250);
}

function addObstacle({x = canvas.width + 40, y, w, h, speed, drift = 0}) {
  obstacles.push({ x, y, w, h, speed, drift });
}

function eventDoubleTrouble() {
  showEventBanner('⚠ Double Trouble');
  const size = 42;
  const y1 = 45 + Math.random() * (canvas.height * .34);
  const y2 = canvas.height * .58 + Math.random() * (canvas.height * .27);
  const speed = GAME.baseSpeed + (level - 1) * 28 + 105;
  addObstacle({ y:y1, w:size, h:size, speed });
  addObstacle({ y:y2, w:size, h:size, speed, x:canvas.width + 95 });
}

function eventBurst() {
  showEventBanner('⚡ Triple Burst');
  const speed = GAME.baseSpeed + (level - 1) * 30 + 120;
  const ys = [
    35 + Math.random() * 115,
    canvas.height * .38 + Math.random() * 100,
    canvas.height - 160 + Math.random() * 90
  ];
  ys.forEach((y, i) => addObstacle({
    x: canvas.width + 55 + i * 125,
    y,
    w: 34 + Math.random() * 10,
    h: 34 + Math.random() * 10,
    speed: speed + i * 8
  }));
}

function eventGate() {
  showEventBanner('▰ Gate Incoming');
  const gap = Math.max(150, 205 - level * 5);
  const gapY = 70 + Math.random() * (canvas.height - gap - 140);
  const width = 46;
  const speed = GAME.baseSpeed + (level - 1) * 24 + 75;
  if (gapY > 16) addObstacle({ y:0, w:width, h:gapY, speed });
  const bottomY = gapY + gap;
  if (bottomY < canvas.height - 16) addObstacle({ y:bottomY, w:width, h:canvas.height-bottomY, speed });
}

function eventDriftSwarm() {
  showEventBanner('↕ Drift Swarm');
  const speed = GAME.baseSpeed + (level - 1) * 27 + 95;
  for (let i = 0; i < 3; i++) {
    const size = 32 + Math.random() * 12;
    addObstacle({
      x: canvas.width + 45 + i * 135,
      y: 55 + Math.random() * (canvas.height - 110 - size),
      w:size,
      h:size,
      speed:speed + i * 10,
      drift:(i % 2 ? -1 : 1) * (70 + Math.random() * 45)
    });
  }
}

function eventRushWave() {
  showEventBanner('🔥 Rush Wave');
  const speed = GAME.baseSpeed + (level - 1) * 30 + 150;
  for (let i = 0; i < 4; i++) {
    const size = 28 + Math.random() * 10;
    addObstacle({
      x: canvas.width + 40 + i * 110,
      y: 30 + Math.random() * (canvas.height - 60 - size),
      w:size,
      h:size,
      speed:speed + Math.random() * 35
    });
  }
}

function triggerRandomEvent() {
  if (level < 3) return;
  const pool = [eventDoubleTrouble];
  if (level >= 4) pool.push(eventBurst);
  if (level >= 5) pool.push(eventGate);
  if (level >= 6) pool.push(eventDriftSwarm);
  if (level >= 7) pool.push(eventRushWave);
  pool[Math.floor(Math.random() * pool.length)]();
  // Give the event a little room so normal spawning doesn't make it unfair.
  spawnTimer = -0.30;
}

function spawnOrb() {
  orbs.push({ x: canvas.width + 20, y: 35 + Math.random() * (canvas.height - 70), r: 10, speed: 175, pulse: 0 });
}

function burst(x,y,count=12,color='accent') {
  for (let i=0;i<count;i++) particles.push({x,y,vx:(Math.random()-.5)*190,vy:(Math.random()-.5)*190,age:0,life:.45+Math.random()*.4,color});
}

function rectHit(a,b) {
  const pad = 4;
  return a.x + pad < b.x+b.w && a.x+a.w-pad > b.x && a.y+pad < b.y+b.h && a.y+a.h-pad > b.y;
}
function orbHit(p,c) {
  const cx=Math.max(p.x,Math.min(c.x,p.x+p.w)), cy=Math.max(p.y,Math.min(c.y,p.y+p.h));
  const dx=c.x-cx, dy=c.y-cy; return dx*dx+dy*dy<c.r*c.r;
}


function updateFireButton() {
  if (!fireBtn || !fireStatus) return;
  fireBtn.disabled = !storedFire;
  fireBtn.classList.toggle('ready', storedFire);
  fireStatus.textContent = storedFire ? 'READY' : 'EMPTY';
}

function shootFireballs() {
  const startX = player.x + player.w + 6;
  const centerY = player.y + player.h / 2;
  fireballs.push(
    { x:startX, y:centerY - 9, r:7, speed:560 },
    { x:startX + 8, y:centerY + 9, r:7, speed:560 }
  );
  showEventBanner('FIREBALLS! · 2 SHOTS');
}

function useStoredFire() {
  if (!running || paused || countdownActive || !storedFire) return;
  storedFire = false;
  updateFireButton();
  shootFireballs();
}

function activateRandomOrbPower() {
  const ability = Math.floor(Math.random() * 3);
  if (ability === 0) {
    score += 250;
    showEventBanner('ORB POWER · +250 POINTS');
    burst(player.x + player.w/2, player.y + player.h/2, 20);
  } else if (ability === 1) {
    if (!storedFire) {
      storedFire = true;
      updateFireButton();
      showEventBanner('ORB POWER · FIRE READY');
      burst(player.x + player.w/2, player.y + player.h/2, 18);
    } else {
      score += 250;
      showEventBanner('FIRE ALREADY READY · +250');
      burst(player.x + player.w/2, player.y + player.h/2, 18);
    }
  } else {
    shieldTimer = 4.5;
    showEventBanner('ORB POWER · SHIELD 4.5s');
    burst(player.x + player.w/2, player.y + player.h/2, 24);
  }
}

function fireballHitsObstacle(f, o) {
  const cx = Math.max(o.x, Math.min(f.x, o.x + o.w));
  const cy = Math.max(o.y, Math.min(f.y, o.y + o.h));
  const dx = f.x - cx, dy = f.y - cy;
  return dx*dx + dy*dy < f.r*f.r;
}

function finishRun() {
  running = false;
  pauseBtn.disabled = true;
  if (animationId) cancelAnimationFrame(animationId);
  animationId = null;
  resetJoystick();
  currentFinalScore = Math.max(0, Math.floor(score));
  personalBest = Math.max(personalBest, currentFinalScore);
  bestEl.textContent = personalBest.toLocaleString();
  document.querySelector('#final-score').textContent = currentFinalScore.toLocaleString();
  const sorted = [...leaderboard].sort((a,b)=>Number(b.score)-Number(a.score)).slice(0,5);
  const cutoff = sorted.length < 5 ? 0 : Number(sorted[sorted.length - 1].score);
  document.querySelector('#game-over-message').textContent = currentFinalScore > cutoff ? 'Top 5 pace — submit your run.' : 'Final score';
  gameOverOverlay.classList.remove('hidden');
}

function update(dt) {
  if (paused) return;
  elapsed += dt;
  if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
  level = Math.min(12, 1 + Math.floor(elapsed / GAME.levelDuration));
  score += dt * (15 + level * 3.4) * GAME.scoreMult;
  scoreEl.textContent = Math.max(0, Math.floor(score)).toLocaleString();
  levelEl.textContent = String(Math.max(1, level));

  let dx=touchMove.x,dy=touchMove.y;
  if(keys.has('arrowleft')||keys.has('a'))dx--;
  if(keys.has('arrowright')||keys.has('d'))dx++;
  if(keys.has('arrowup')||keys.has('w'))dy--;
  if(keys.has('arrowdown')||keys.has('s'))dy++;
  const magnitude = Math.hypot(dx,dy);
  if(magnitude>1){dx/=magnitude;dy/=magnitude;}
  player.x=Math.max(0,Math.min(canvas.width-player.w,player.x+dx*player.speed*dt));
  player.y=Math.max(0,Math.min(canvas.height-player.h,player.y+dy*player.speed*dt));

  spawnTimer += dt;
  // Levels 1-2 establish the rhythm. Level 3+ ramps much more aggressively.
  const levelPressure = level <= 2 ? (level - 1) * .035 : .035 + (level - 2) * .052;
  const gap = Math.max(GAME.minimumGap, GAME.spawnBase - levelPressure);
  if (spawnTimer >= gap) {
    spawnTimer = 0;
    spawnObstacle();
    if (level >= 5 && Math.random() < .16 + Math.min(.18, (level - 5) * .025)) spawnObstacle();
  }

  if (level >= 3) {
    eventTimer += dt;
    if (eventTimer >= nextEventAt) {
      eventTimer = 0;
      triggerRandomEvent();
      nextEventAt = Math.max(4.8, 8.5 - level * .35) + Math.random() * 2.8;
    }
  }

  orbTimer += dt;
  if(orbTimer >= GAME.orbEvery){orbTimer=0;spawnOrb();}

  obstacles.forEach(o=>{o.x-=o.speed*dt;o.y+=o.drift*dt;if(o.y<0||o.y+o.h>canvas.height)o.drift*=-1;});
  orbs.forEach(o=>{o.x-=o.speed*dt;o.pulse+=dt*5;});
  fireballs.forEach(f=>{f.x+=f.speed*dt;});
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.age+=dt;});
  obstacles=obstacles.filter(o=>o.x+o.w>-30);
  orbs=orbs.filter(o=>o.x+o.r>-30);
  fireballs=fireballs.filter(f=>f.x-f.r<canvas.width+30);
  particles=particles.filter(p=>p.age<p.life);

  // Fireballs destroy the first obstacle they touch.
  for (let fi = fireballs.length - 1; fi >= 0; fi--) {
    let destroyed = false;
    for (let oi = obstacles.length - 1; oi >= 0; oi--) {
      if (fireballHitsObstacle(fireballs[fi], obstacles[oi])) {
        burst(obstacles[oi].x + obstacles[oi].w/2, obstacles[oi].y + obstacles[oi].h/2, 18, 'danger');
        obstacles.splice(oi, 1);
        fireballs.splice(fi, 1);
        destroyed = true;
        break;
      }
    }
    if (destroyed) continue;
  }

  for(const obstacle of obstacles){
    if(rectHit(player,obstacle)){
      if (shieldTimer > 0) {
        burst(obstacle.x + obstacle.w/2, obstacle.y + obstacle.h/2, 18);
        obstacle.x = -999;
        continue;
      }
      burst(player.x+17,player.y+17,20,'danger');finishRun();return;
    }
  }

  orbs=orbs.filter(o=>{
    if(orbHit(player,o)){
      streak++;
      orbPowerCount++;
      if (orbCountEl) orbCountEl.textContent = `${orbPowerCount}/10`;
      burst(o.x,o.y,14);
      if (orbPowerCount >= 10) {
        orbPowerCount = 0;
        if (orbCountEl) orbCountEl.textContent = '0/10';
        activateRandomOrbPower();
      }
      return false;
    }
    return true;
  });
}

function currentTheme() {
  return LEVEL_THEMES[(Math.max(1, level) - 1) % LEVEL_THEMES.length];
}

function drawCharacter(now) {
  const character = CHARACTERS[selectedCharacter];
  const bob = Math.sin((now || performance.now()) / 115) * 2.5;
  const x = player.x + player.w/2;
  const y = player.y + player.h/2 + bob;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(character.rotate + Math.sin((now || performance.now())/220)*0.025);
  ctx.font = '40px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.shadowBlur=16;
  ctx.shadowColor='rgba(124,92,255,.8)';
  ctx.fillText(character.emoji,0,0);
  ctx.restore();
}

function draw(now) {
  if (!ctx) return;
  const theme = currentTheme();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const bg = ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  bg.addColorStop(0,theme.bg1); bg.addColorStop(1,theme.bg2);
  ctx.fillStyle=bg; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle=theme.grid; ctx.lineWidth=1;
  for(let x=0;x<canvas.width;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke();}
  for(let y=0;y<canvas.height;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke();}

  obstacles.forEach(o=>{ctx.fillStyle=theme.obstacle;ctx.shadowBlur=14;ctx.shadowColor=theme.glow;ctx.beginPath();if(ctx.roundRect){ctx.roundRect(o.x,o.y,o.w,o.h,7);}else{ctx.rect(o.x,o.y,o.w,o.h);}ctx.fill();ctx.shadowBlur=0;});
  orbs.forEach(o=>{ctx.fillStyle='#f6e05e';ctx.shadowBlur=18;ctx.shadowColor='#f6e05e';ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='rgba(246,224,94,.35)';ctx.beginPath();ctx.arc(o.x,o.y,o.r+5+Math.sin(o.pulse)*2,0,Math.PI*2);ctx.stroke();});
  fireballs.forEach(f=>{ctx.save();ctx.fillStyle='#ff7a1a';ctx.shadowBlur=18;ctx.shadowColor='#ff3d00';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();ctx.restore();});
  particles.forEach(p=>{ctx.globalAlpha=Math.max(0,1-p.age/p.life);ctx.fillStyle=p.color==='danger'?theme.obstacle:'#7c5cff';ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();});
  ctx.globalAlpha=1;
  drawCharacter(now);
  if (shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle='rgba(100,210,255,.95)';
    ctx.lineWidth=4;
    ctx.shadowBlur=16;
    ctx.shadowColor='rgba(100,210,255,.8)';
    ctx.beginPath();
    ctx.arc(player.x+player.w/2,player.y+player.h/2,30+Math.sin((now||0)/100)*2,0,Math.PI*2);
    ctx.stroke();
    ctx.restore();
  }
}

function loop(now){
  if(!running)return;
  const dt=Math.min(Math.max(0,(now-lastTime)/1000),.033);
  lastTime=now;
  update(dt);
  draw(now);
  if(running)animationId=requestAnimationFrame(loop);
}

async function submitScore(name, scoreValue) {
  if (!SUPABASE_ENABLED) {
    const qualifies = leaderboard.length < 5 || scoreValue > Number([...leaderboard].sort((a,b)=>Number(b.score)-Number(a.score)).slice(0,5).at(-1)?.score || 0);
    if (qualifies) {
      leaderboard.push({ name, score: scoreValue });
      leaderboard.sort((a,b)=>Number(b.score)-Number(a.score));
      leaderboard = leaderboard.slice(0,5);
    }
    return qualifies;
  }
  // Avoid writing scores that are already below the current Top 5.
  await loadLeaderboard();
  const currentTop = [...leaderboard].sort((a,b)=>Number(b.score)-Number(a.score)).slice(0,5);
  const cutoff = currentTop.length < 5 ? -1 : Number(currentTop[currentTop.length - 1].score);
  if (currentTop.length >= 5 && scoreValue <= cutoff) return false;

  const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/scores`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    },
    body: JSON.stringify({ name, score: scoreValue })
  });
  if (!res.ok) throw new Error(`Could not submit score (${res.status})`);
  const inserted = await res.json();
  const insertedId = inserted?.[0]?.id;
  await loadLeaderboard();
  return insertedId ? leaderboard.some(x => Number(x.id) === Number(insertedId)) : leaderboard.some(x => x.name === name && Number(x.score) === scoreValue);
}

function openSubmit(){
  gameOverOverlay.classList.add('hidden');
  submitOverlay.classList.remove('hidden');
  document.querySelector('#submit-score-value').textContent=currentFinalScore.toLocaleString();
  playerName.value=''; charCount.textContent='0'; nameMessage.textContent='';
  setTimeout(()=>playerName.focus(),0);
}

async function confirmSubmit(){
  const name=playerName.value.trim().slice(0,15);
  if(!name){nameMessage.textContent='Enter a name.';return;}
  nameMessage.textContent='Submitting…';
  try{
    const madeTop5=await submitScore(name,currentFinalScore);
    const sorted=[...leaderboard].sort((a,b)=>Number(b.score)-Number(a.score)).slice(0,5);
    const cutoff=sorted.length>=5?Number(sorted[sorted.length-1].score):0;
    document.querySelector('#result-badge').textContent=madeTop5?'TOP 5':'RUN COMPLETE';
    document.querySelector('#result-title').textContent=madeTop5?'You made the Top 5!':'Not Top 5 yet';
    document.querySelector('#result-text').textContent=madeTop5?`${name} entered the all-time leaderboard with ${currentFinalScore.toLocaleString()} points.`:`You scored ${currentFinalScore.toLocaleString()}. Beat ${cutoff.toLocaleString()} to enter the Top 5.`;
    submitOverlay.classList.add('hidden'); resultOverlay.classList.remove('hidden');
  }catch(err){console.error(err);nameMessage.textContent='Could not submit. Check leaderboard setup.';}
}

document.querySelector('#play-btn').addEventListener('click',startRun);
document.querySelector('#play-again-btn').addEventListener('click',startRun);
document.querySelector('#submit-btn').addEventListener('click',openSubmit);
document.querySelector('#back-btn').addEventListener('click',()=>{stopRun();showScreen('menu');});
document.querySelector('#game-back-btn').addEventListener('click',()=>{stopRun();showScreen('menu');});
document.querySelector('#pause-btn').addEventListener('click',()=>togglePause());
document.querySelector('#resume-btn').addEventListener('click',()=>togglePause(false));
document.querySelector('#cancel-submit-btn').addEventListener('click',()=>{submitOverlay.classList.add('hidden');gameOverOverlay.classList.remove('hidden');});
document.querySelector('#confirm-submit-btn').addEventListener('click',confirmSubmit);
document.querySelector('#result-back-btn').addEventListener('click',async()=>{stopRun();await loadLeaderboard();showScreen('menu');});
playerName.addEventListener('input',()=>{charCount.textContent=String(playerName.value.length);nameMessage.textContent='';});
playerName.addEventListener('keydown',e=>{if(e.key==='Enter')confirmSubmit();});

function isTypingTarget(target) {
  return target instanceof HTMLInputElement ||
         target instanceof HTMLTextAreaElement ||
         target instanceof HTMLSelectElement ||
         target?.isContentEditable;
}

window.addEventListener('keydown',e=>{
  // Never hijack keys while the player is typing a name or using another form control.
  if (isTypingTarget(e.target)) return;

  const k=e.key.toLowerCase();
  const gameActive=screens.game.classList.contains('active');

  if(gameActive && running && ['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(k)){
    e.preventDefault();
    keys.add(k);
  }

  if(gameActive && k==='p'){
    e.preventDefault();
    togglePause();
  }

  if(gameActive && running && (k===' ' || k==='spacebar')){
    e.preventDefault();
    useStoredFire();
  }
});

window.addEventListener('keyup',e=>{
  if (isTypingTarget(e.target)) return;
  keys.delete(e.key.toLowerCase());
});
// Mobile / touch: left virtual analog joystick controls movement.
// The right-side Fire button only becomes active when the random fire ability is stored.
function resetJoystick() {
  touchMove.x = 0;
  touchMove.y = 0;
  joystickPointerId = null;
  if (joystickKnob) joystickKnob.style.transform = 'translate(0px, 0px)';
}

function updateJoystickFromPointer(e) {
  if (!joystick || !joystickKnob) return;
  const rect = joystick.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  let dx = e.clientX - centerX;
  let dy = e.clientY - centerY;
  const maxRadius = rect.width * 0.32;
  const distance = Math.hypot(dx, dy);
  if (distance > maxRadius && distance > 0) {
    dx = dx / distance * maxRadius;
    dy = dy / distance * maxRadius;
  }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove.x = dx / maxRadius;
  touchMove.y = dy / maxRadius;
}

if (joystick) {
  joystick.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    joystickPointerId = e.pointerId;
    try { joystick.setPointerCapture(e.pointerId); } catch (_) {}
    updateJoystickFromPointer(e);
  });

  joystick.addEventListener('pointermove', e => {
    if (joystickPointerId !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromPointer(e);
  });

  ['pointerup','pointercancel','lostpointercapture'].forEach(evt => {
    joystick.addEventListener(evt, e => {
      if (joystickPointerId === null || e.pointerId === undefined || e.pointerId === joystickPointerId) resetJoystick();
    });
  });
}

if (fireBtn) {
  fireBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    useStoredFire();
  });
}

refreshSelections();
loadLeaderboard();
draw(performance.now());
