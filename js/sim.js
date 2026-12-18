import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRobot, createStage } from './robot.js';
import { loadPhotos } from './textures.js';
import { PARTS, PART_BY_ID } from './parts.js';
import { renderWiring, legendHTML, connectionsFor } from './wiring.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 3D ----------
const canvas = document.getElementById('view');
const { renderer, scene, camera } = createStage(canvas);
const robot = createRobot();
scene.add(robot.root);
loadPhotos();

const HOME_POS = new THREE.Vector3(46, 38, 56);
const HOME_TARGET = new THREE.Vector3(0, 9, 0);
camera.position.copy(HOME_POS);
const controls = new OrbitControls(camera, canvas);
controls.target.copy(HOME_TARGET);
controls.enableDamping = true;
controls.minDistance = 18;
controls.maxDistance = 140;
controls.maxPolarAngle = Math.PI * 0.49;

// chuyển camera mượt
let fly = null; // { target, pos, t }
function flyTo(target, pos) {
  fly = { fromT: controls.target.clone(), fromP: camera.position.clone(), target, pos, t: reduce ? 1 : 0 };
}

// ---------- Tháo rời ----------
const slider = document.getElementById('explode');
const out = document.getElementById('explodeVal');
let explodeGoal = 0, explodeCur = 0;
function setSlider(v) {
  slider.value = v;
  slider.style.setProperty('--p', v + '%');
  out.textContent = v + '%';
  explodeGoal = v / 100;
}
slider.addEventListener('input', () => setSlider(+slider.value));
setSlider(0);

// Vỏ: tự đóng khi lắp kín, tự mở khi tháo rời / chọn linh kiện; nút để mở hẳn
const shellBtn = document.getElementById('shellBtn');
let shellOpen = false;
function setShellOpen(v) {
  shellOpen = v;
  robot.setShell(v ? 1 : null);
  shellBtn.textContent = v ? 'Đóng vỏ' : 'Mở vỏ';
  shellBtn.setAttribute('aria-pressed', v);
}
shellBtn.onclick = () => setShellOpen(!shellOpen);

document.getElementById('reset').onclick = () => {
  stopMatch();
  Object.assign(pose, { x: 0, z: 0, h: 0 });
  select(null);
  flyTo(HOME_TARGET.clone(), HOME_POS.clone());
};

// ---------- Chọn linh kiện ----------
let selected = null;
const chipsEl = document.getElementById('chips');
const chipAll = document.createElement('button');
chipAll.className = 'chip on';
chipAll.textContent = 'Tất cả';
chipAll.onclick = () => select(null);
chipsEl.appendChild(chipAll);
const chips = {};
for (const p of PARTS) {
  const c = document.createElement('button');
  c.className = 'chip';
  c.innerHTML = `<i style="background:${p.color}"></i>${p.name}`;
  c.onclick = () => select(selected === p.id ? null : p.id);
  chipsEl.appendChild(c);
  chips[p.id] = c;
}

function select(id, { moveCamera = true } = {}) {
  selected = id;
  robot.setFocus(id ? [id] : null);
  chipAll.classList.toggle('on', !id);
  for (const k in chips) chips[k].classList.toggle('on', k === id);
  if (id) chips[id].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  wiring.focus(id);
  renderDatasheet();
  if (id && moveCamera) {
    const b = robot.boundsAt([id], explodeGoal);
    const c = b.getCenter(new THREE.Vector3());
    const r = b.getSize(new THREE.Vector3()).length() / 2;
    const dir = camera.position.clone().sub(controls.target).normalize();
    const dist = THREE.MathUtils.clamp(r * 4, 36, 70);
    flyTo(c, c.clone().add(dir.multiplyScalar(dist)));
  }
  history.replaceState(null, '', id ? '#' + id : location.pathname);
}

// ---------- Lọc nhiễu nút (chỉ hiện ở Nút START) ----------
const DEBOUNCE_HTML = `
  <h4>Lọc nhiễu nút (debounce)</h4>
  <svg class="wave" viewBox="0 0 340 132" aria-label="Tín hiệu nút trước và sau lọc nhiễu">
    <text x="8" y="14">thô (D10)</text>
    <polyline fill="none" stroke="#ef2c48" stroke-width="2" points="8,22 60,22 60,48 64,48 64,22 67,22 67,48 71,48 71,26 73,26 73,48 220,48 220,22 223,22 223,46 227,46 227,22 230,22 230,44 233,44 233,22 332,22"/>
    <text x="8" y="76">sau lọc 30 ms</text>
    <polyline fill="none" stroke="#00a6c2" stroke-width="2.4" points="8,84 104,84 104,110 263,110 263,84 332,84"/>
    <rect x="73" y="54" width="31" height="60" fill="#f2a900" opacity=".16"/>
    <text x="76" y="126">30 ms</text>
    <text x="110" y="104">nhấn</text>
    <path d="M263 84 v-6" stroke="#ef2c48" stroke-width="2"/>
    <text x="236" y="126" style="fill:#ef2c48">nhả → đếm 5 s</text>
  </svg>
  <ol class="steps">
    <li><b>Phần mềm:</b> chỉ nhận khi mức giữ nguyên ≥ 30 ms, dùng <code>millis()</code> (không <code>delay()</code>).</li>
    <li><b>Phần cứng:</b> tụ 100 nF – 1 µF song song nút + điện trở 100 Ω nối tiếp; cần sạch hẳn thì qua Schmitt 74HC14.</li>
    <li><b>Bắt cạnh nhả:</b> chỉ kích khi LOW → HIGH đã ổn định, giữ nút không làm robot tự chạy.</li>
  </ol>
  <pre class="code"><span class="k">const byte</span> BTN = <span class="n">10</span>;        <span class="c">// nút nối D10 ↔ GND</span>
<span class="k">bool</span> raw = HIGH, stable = HIGH;
<span class="k">unsigned long</span> tChange = <span class="n">0</span>;

<span class="k">void</span> setup() { pinMode(BTN, INPUT_PULLUP); }

<span class="k">void</span> loop() {
  <span class="k">bool</span> r = digitalRead(BTN);
  <span class="k">if</span> (r != raw) { raw = r; tChange = millis(); } <span class="c">// còn rung</span>
  <span class="k">if</span> (millis() - tChange > <span class="n">30</span> && raw != stable) {
    stable = raw;                       <span class="c">// đã ổn định</span>
    <span class="k">if</span> (stable == HIGH) startMatch();  <span class="c">// vừa NHẢ nút</span>
  }
}
<span class="k">void</span> startMatch() { delay(<span class="n">5000</span>); <span class="c">/* luật: chờ 5 s */</span> }</pre>`;

// ---------- Datasheet ----------
const ds = document.getElementById('tab-datasheet');
function renderDatasheet() {
  if (!selected) {
    ds.innerHTML = `
      <div class="bom-head"><h3>Danh sách linh kiện</h3><span>${PARTS.length} mục</span></div>
      <ul class="bom">${PARTS.map((p) => `
        <li><button data-id="${p.id}"><i style="background:${p.color}"></i><span>${p.name}</span><small>×${p.qty}</small></button></li>`).join('')}
      </ul>`;
    ds.querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => select(b.dataset.id)));
    return;
  }
  const p = PART_BY_ID[selected];
  const conns = connectionsFor(p.id);
  ds.innerHTML = `
    <button class="ds-back">← Tất cả linh kiện</button>
    <div class="ds">
      <span class="tag" style="color:${p.color};background:${p.color}1a">${p.tag}</span>
      <h2>${p.name} <small>×${p.qty}</small></h2>
      <p class="line">${p.line}</p>
      <ul class="specs">${p.specs.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>
      <div class="tip">💡 ${p.tip}</div>
      ${p.debounce ? DEBOUNCE_HTML : ''}
      ${conns.length ? `
        <h4>Nối dây</h4>
        <div class="pins">${conns.map((c) => `<div><i style="background:${c.color}"></i><span>${c.text} <em>· ${c.note}</em></span></div>`).join('')}</div>
        <button class="link-btn">Xem trên sơ đồ →</button>` : ''}
    </div>`;
  ds.querySelector('.ds-back').onclick = () => select(null);
  const lb = ds.querySelector('.link-btn');
  if (lb) lb.onclick = () => setTab('wiring');
}

// ---------- Nối dây ----------
document.getElementById('legend').innerHTML = legendHTML();
const wiring = renderWiring(document.getElementById('wiring'), {
  colors: Object.fromEntries(PARTS.map((p) => [p.id, p.color])),
  onPick: (id) => select(selected === id ? null : id),
});

// ---------- Tab ----------
const layout = document.getElementById('layout');
const tabs = document.querySelectorAll('.tabs button');
function setTab(name) {
  tabs.forEach((t) => t.classList.toggle('on', t.dataset.tab === name));
  document.querySelectorAll('.tabpane').forEach((p) => p.classList.toggle('on', p.id === 'tab-' + name));
  layout.classList.toggle('wide', name === 'wiring');
}
tabs.forEach((t) => (t.onclick = () => setTab(t.dataset.tab)));

// ---------- Chuột trên 3D ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const label = document.getElementById('hoverlabel');
let down = null;

function pickAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return robot.pick(ray);
}

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons) return;
  const id = pickAt(e);
  robot.setHover(id);
  canvas.classList.toggle('pointer', !!id);
  if (id) {
    const r = canvas.getBoundingClientRect();
    label.textContent = PART_BY_ID[id].name;
    label.style.left = e.clientX - r.left + 'px';
    label.style.top = e.clientY - r.top + 'px';
    label.style.opacity = 1;
  } else label.style.opacity = 0;
});
canvas.addEventListener('pointerleave', () => { robot.setHover(null); label.style.opacity = 0; });
canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const id = pickAt(e);
  select(id && id !== selected ? id : null); // bấm chỗ trống hoặc bấm lại để bỏ chọn
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') select(null); });

// ---------- Nút START: nhấn & nhả → đếm 5 s → chạy ----------
const startBtn = document.getElementById('startBtn');
const startHint = document.getElementById('startHint');
const cdEl = document.getElementById('countdown');
const statusEl = document.getElementById('status');
const DEBOUNCE_MS = 30;
const pose = { x: 0, z: 0, h: 0 };
const match = { state: 'idle', t: 0, mode: 'fwd', modeT: 0, turnDir: 1, timer: null };
let releaseTimer = null;

function setStatus(text, cls = '') {
  statusEl.className = 'status' + (text ? ' on ' + cls : '');
  statusEl.innerHTML = text ? `<i></i>${text}` : '';
}

function pressDown() {
  clearTimeout(releaseTimer);
  startBtn.classList.add('down');
  robot.pressButton(true);
}
function pressUp() {
  if (!startBtn.classList.contains('down')) return;
  startBtn.classList.remove('down');
  robot.pressButton(false);
  // mô phỏng lọc nhiễu: chỉ nhận khi đã nhả ổn định 30 ms
  releaseTimer = setTimeout(onRelease, DEBOUNCE_MS);
}
startBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); startBtn.setPointerCapture(e.pointerId); pressDown(); });
startBtn.addEventListener('pointerup', pressUp);
startBtn.addEventListener('pointercancel', () => { startBtn.classList.remove('down'); robot.pressButton(false); });
startBtn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); pressDown(); } });
startBtn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') pressUp(); });

function onRelease() {
  if (match.state === 'idle') startCountdown();
  else stopMatch();
}

function startCountdown() {
  match.state = 'count';
  select(null, { moveCamera: false });
  setSlider(0);
  setShellOpen(false);
  slider.disabled = true;
  startBtn.classList.add('run');
  startBtn.querySelector('span').textContent = 'DỪNG';
  startHint.textContent = 'nhấn & nhả để dừng';
  flyTo(new THREE.Vector3(pose.x, 0, pose.z), new THREE.Vector3(pose.x + 52, 62, pose.z + 66));
  setStatus('Đã nhả nút · chờ 5 s theo luật', 'warn');
  let n = 5;
  const tick = () => {
    if (match.state !== 'count') return;
    if (n === 0) { cdEl.innerHTML = ''; runMatch(); return; }
    cdEl.className = 'countdown';
    void cdEl.offsetWidth;
    cdEl.className = 'countdown pop';
    cdEl.innerHTML = `<div><span>${n}</span><small>giây</small></div>`;
    n--;
    match.timer = setTimeout(tick, reduce ? 1000 : 1000);
  };
  tick();
}

function runMatch() {
  match.state = 'run';
  match.mode = 'fwd';
  match.modeT = 0;
  setStatus('Tiến lên · tìm đối thủ');
}

function stopMatch() {
  clearTimeout(match.timer);
  match.state = 'idle';
  cdEl.innerHTML = '';
  slider.disabled = false;
  startBtn.classList.remove('run');
  startBtn.querySelector('span').textContent = 'START';
  startHint.textContent = 'nhấn & nhả';
  robot.setHover(null);
  setStatus('');
}

const TRACK = 17.4;  // khoảng cách 2 bánh (cm)
const WHEEL_R = 3.25;
const SPEED = 30;    // cm/s (mô phỏng chậm cho dễ xem)
const LINE_R = 36;   // mép trong vạch trắng
const SENSORS = [[-6.8, 7.8], [6.8, 7.8]]; // TCRT5000 (toạ độ trên robot)

function lineSeen() {
  const c = Math.cos(pose.h), s = Math.sin(pose.h);
  return SENSORS.some(([lx, lz]) => {
    const wx = pose.x + lx * c + lz * s;
    const wz = pose.z - lx * s + lz * c;
    return Math.hypot(wx, wz) > LINE_R;
  });
}

function stepMatch(dt, time) {
  let vL = 0, vR = 0; // bánh x− và x+
  match.modeT += dt;
  if (match.mode === 'fwd') {
    const wob = 0.12 * Math.sin(time * 0.9);
    vL = SPEED * (1 + wob); vR = SPEED * (1 - wob);
    if (lineSeen()) { match.mode = 'back'; match.modeT = 0; robot.setHover('tcrt'); setStatus('TCRT5000 thấy vạch trắng → lùi', 'hit'); }
  } else if (match.mode === 'back') {
    vL = vR = -SPEED;
    if (match.modeT > 0.5) { match.mode = 'turn'; match.modeT = 0; match.turnDir = Math.random() < 0.5 ? 1 : -1; match.turnFor = 0.45 + Math.random() * 0.5; setStatus('Xoay tìm hướng mới', 'warn'); }
  } else if (match.mode === 'turn') {
    vL = match.turnDir * SPEED; vR = -match.turnDir * SPEED;
    if (match.modeT > match.turnFor) { match.mode = 'fwd'; match.modeT = 0; robot.setHover(null); setStatus('Tiến lên · tìm đối thủ'); }
  }
  const v = (vL + vR) / 2;
  const w = (vL - vR) / TRACK;
  pose.h += w * dt;
  pose.x += Math.sin(pose.h) * v * dt;
  pose.z += Math.cos(pose.h) * v * dt;
  robot.spinWheels((vL / WHEEL_R) * dt, (vR / WHEEL_R) * dt);
  controls.target.lerp(new THREE.Vector3(pose.x, 2, pose.z), 1 - Math.pow(0.2, dt));
}

// ---------- Vòng lặp ----------
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  explodeCur += (explodeGoal - explodeCur) * (reduce ? 1 : 1 - Math.pow(0.001, dt));
  robot.setExplode(explodeCur);
  if (match.state === 'run') stepMatch(dt, clock.elapsedTime);
  robot.root.position.set(pose.x, 0, pose.z);
  robot.root.rotation.y = pose.h;
  robot.update(dt, clock.elapsedTime);

  if (fly) {
    fly.t = Math.min(1, fly.t + dt / 0.8);
    const k = 1 - Math.pow(1 - fly.t, 3);
    controls.target.lerpVectors(fly.fromT, fly.target, k);
    camera.position.lerpVectors(fly.fromP, fly.pos, k);
    if (fly.t >= 1) fly = null;
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

renderDatasheet();
const initial = location.hash.slice(1);
if (PART_BY_ID[initial]) select(initial);
else if (initial === 'wiring') setTab('wiring');
frame();
