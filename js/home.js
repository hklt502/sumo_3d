import * as THREE from 'three';
import { createRobot, createStage } from './robot.js';
import { PART_BY_ID, STORY } from './parts.js';
import { loadPhotos } from './textures.js';
import { PHOTOS } from './photos.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ảnh thật (tối đa 2) + ghi nguồn
function photoHTML(ids) {
  const ph = ids.map((id) => PHOTOS[id]).filter(Boolean).slice(0, 2);
  if (!ph.length) return '';
  const imgs = ph.map((p) => `<img src="assets/photos/real/${p.src}" alt="${p.alt}" width="800" height="450" loading="lazy" decoding="async">`).join('');
  const credit = ph.map((p) => `<a href="${p.url}" target="_blank" rel="noopener">${p.by}</a> · <a href="${p.lic[1]}" target="_blank" rel="noopener license">${p.lic[0]}</a>`).join(' &nbsp;|&nbsp; ');
  return `<figure class="photo n${ph.length}"><div class="imgs">${imgs}<span class="ph-tag">Ảnh thật</span></div><figcaption>Ảnh: ${credit} · đã cắt</figcaption></figure>`;
}

// ---------- Dựng các chương từ dữ liệu ----------
const main = document.getElementById('story');
const finalSec = main.querySelector('.final');
STORY.forEach((ch, i) => {
  const sec = document.createElement('section');
  sec.className = 'chapter' + (i % 2 ? ' right' : '');
  const parts = ch.ids.map((id) => PART_BY_ID[id]);
  const lead = parts[0];
  const specs = lead.specs.slice(0, 3);
  const tagCls = { Nguồn: 'amber', 'Truyền động': 'red', 'Điều khiển': 'red' }[lead.tag] || '';
  sec.innerHTML = `
    <article class="card">
      <span class="num">${String(i + 1).padStart(2, '0')} / ${String(STORY.length).padStart(2, '0')}</span>
      <span class="tag ${tagCls}">${lead.tag}</span>
      ${photoHTML(ch.ids)}
      <h2>${ch.title}</h2>
      <p>${ch.text}</p>
      ${parts.length > 1 ? `<div class="parts">${parts.map((p) => `<span style="color:${p.color};border-color:${p.color}55">${p.name} ×${p.qty}</span>`).join('')}</div>` : ''}
      <ul class="specs">${specs.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>
      <a class="mini-cta" href="sim.html#${lead.id}">Xem trong mô phỏng <span aria-hidden="true">→</span></a>
    </article>`;
  main.insertBefore(sec, finalSec);
});

const sections = [...main.querySelectorAll('section')];

// ---------- Cảnh 3D ----------
const canvas = document.getElementById('bg');
const { renderer, scene, camera } = createStage(canvas, { ring: false, bench: true, fog: '#22201d' });
const robot = createRobot();
scene.add(robot.root);
loadPhotos(); // ảnh chụp thật (nếu có) thay cho bề mặt vẽ sẵn

const EXPLODE = 0.6;
const deg = THREE.MathUtils.degToRad;
// góc nhìn cho từng chương: [phương vị, độ cao, hệ số khoảng cách]
const VIEWS = [
  [35, 28, 1.0],   // khung & xẻng
  [115, 18, 1.0],  // động cơ & bánh
  [-35, 52, 1.0],  // L298N
  [25, 58, 0.78],  // Nano (bo nhỏ → lại gần hơn)
  [8, 22, 1.0],    // cảm biến
  [-65, 38, 1.0],  // nguồn
];

const keys = [];
keys.push({ az: deg(40), el: deg(22), dist: 92, target: new THREE.Vector3(0, 3, 0), explode: 0, shift: 0.2, ids: null });
STORY.forEach((ch, i) => {
  const b = robot.boundsAt(ch.ids, EXPLODE);
  const c = b.getCenter(new THREE.Vector3());
  const r = b.getSize(new THREE.Vector3()).length() / 2;
  const [az, el, k] = VIEWS[i];
  keys.push({ az: deg(az), el: deg(el), dist: Math.max(40, r * 3.6) * k, target: c, explode: EXPLODE, shift: i % 2 ? -0.2 : 0.2, ids: ch.ids });
});
keys.push({ az: deg(-25 + 360), el: deg(22), dist: 112, target: new THREE.Vector3(0, -4, 0), explode: 0, shift: 0, ids: null });

// ---------- Cuộn ----------
let scrollF = 0;
function sectionCenters() {
  const vh = innerHeight;
  return sections.map((s) => s.offsetTop + s.offsetHeight / 2 - vh / 2);
}
let centers = sectionCenters();
addEventListener('resize', () => (centers = sectionCenters()));

function computeF() {
  const y = scrollY;
  if (y <= centers[0]) return 0;
  for (let i = 0; i < centers.length - 1; i++) {
    if (y <= centers[i + 1]) return i + (y - centers[i]) / (centers[i + 1] - centers[i]);
  }
  return centers.length - 1;
}

const progress = document.getElementById('progress');
const dotsNav = document.getElementById('dots');
const labels = ['Mở đầu', ...STORY.map((s) => s.title), 'Vào mô phỏng'];
const dots = sections.map((s, i) => {
  const b = document.createElement('button');
  b.title = labels[i];
  b.setAttribute('aria-label', labels[i]);
  b.onclick = () => scrollTo({ top: centers[i], behavior: reduce ? 'auto' : 'smooth' });
  dotsNav.appendChild(b);
  return b;
});

function onScroll() {
  scrollF = computeF();
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
  const near = Math.round(scrollF);
  dots.forEach((d, i) => d.classList.toggle('on', i === near));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const io = new IntersectionObserver(
  (es) => es.forEach((e) => e.target.classList.toggle('in', e.isIntersecting)),
  { threshold: 0.35 }
);
sections.forEach((s) => io.observe(s));

// ---------- Nội suy camera ----------
const smooth = (t) => t * t * (3 - 2 * t);
function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

const cur = { az: keys[0].az, el: keys[0].el, dist: keys[0].dist, target: keys[0].target.clone(), explode: 0, shift: keys[0].shift };
const mouse = new THREE.Vector2();
addEventListener('pointermove', (e) => {
  mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
});

const clock = new THREE.Clock();
let spin = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const i = Math.min(Math.floor(scrollF), keys.length - 2);
  const a = smooth(THREE.MathUtils.clamp(scrollF - i, 0, 1));
  const A = keys[i], B = keys[i + 1];

  // tự xoay ở phần mở đầu và phần kết
  const heroW = THREE.MathUtils.clamp(1 - scrollF, 0, 1);
  const finW = THREE.MathUtils.clamp(scrollF - (keys.length - 2), 0, 1);
  if (!reduce) spin += dt * 0.25 * Math.max(heroW, finW);

  const goal = {
    az: lerpAngle(A.az, B.az, a) + spin * Math.max(heroW, finW) + mouse.x * 0.12,
    el: THREE.MathUtils.lerp(A.el, B.el, a) - mouse.y * 0.06,
    dist: THREE.MathUtils.lerp(A.dist, B.dist, a),
    target: A.target.clone().lerp(B.target, a),
    explode: THREE.MathUtils.lerp(A.explode, B.explode, a),
    shift: THREE.MathUtils.lerp(A.shift, B.shift, a),
  };
  const k = reduce ? 1 : 1 - Math.pow(0.002, dt);
  cur.az = lerpAngle(cur.az, goal.az, k);
  cur.el += (goal.el - cur.el) * k;
  cur.dist += (goal.dist - cur.dist) * k;
  cur.target.lerp(goal.target, k);
  cur.explode += (goal.explode - cur.explode) * k;
  cur.shift += (goal.shift - cur.shift) * k;

  robot.setExplode(cur.explode);
  const near = Math.round(scrollF);
  robot.setFocus(Math.abs(scrollF - near) < 0.38 ? keys[near].ids : null);
  robot.update(dt, t);

  const dist = cur.dist * (canvas.clientWidth < 720 ? 1.5 : 1); // mobile: lùi xa hơn
  camera.position.set(
    cur.target.x + dist * Math.sin(cur.az) * Math.cos(cur.el),
    cur.target.y + dist * Math.sin(cur.el),
    cur.target.z + dist * Math.cos(cur.az) * Math.cos(cur.el)
  );
  camera.lookAt(cur.target);

  // dời khung hình để robot nằm cạnh thẻ chữ (mobile: robot nằm trên)
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 720) camera.setViewOffset(w, h, 0, h * 0.2, w, h);
  else camera.setViewOffset(w, h, -cur.shift * w, 0, w, h);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
