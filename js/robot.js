// Mô hình 3D robot sumo dựng bằng hình khối (đơn vị: cm, 1 đơn vị = 1 cm).
// Trục: x = trái/phải, y = lên, z = phía trước (xẻng ở +z).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { decal, decalMat } from './textures.js';
import { createBench } from './bench.js';

const CYAN = new THREE.Color('#00e5ff');
const RED = new THREE.Color('#ff2e4d');

function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.r ?? 0.55,
    metalness: o.m ?? 0.1,
    transparent: o.opacity !== undefined,
    opacity: o.opacity ?? 1,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.ei ?? 1,
  });
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function cyl(r, len, material, axis = 'y', x = 0, y = 0, z = 0, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), material);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function edges(mesh, color = '#00e5ff', opacity = 0.55) {
  const l = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  l.raycast = () => {};
  l.userData.isEdge = true;
  mesh.add(l);
  return mesh;
}

// ---------- Từng linh kiện ----------

function plate(w, d, y, z = 0) {
  const m = box(w, 0.3, d, mat('#bfe6ee', { r: 0.15, m: 0.1, opacity: 0.6 }), 0, y, z);
  return edges(m, '#0096ad', 0.85);
}

function chassisBottom() {
  const g = new THREE.Group();
  g.add(plate(20, 20, 5));
  const brass = mat('#c9a54c', { r: 0.3, m: 0.85 });
  for (const [x, z] of [[-9.2, -9.2], [9.2, -9.2], [-9.2, 7.2], [9.2, 7.2]]) {
    g.add(cyl(0.28, 5.2, brass, 'y', x, 7.75, z, 12));
  }
  return g;
}

function chassisTop() {
  const g = new THREE.Group();
  g.add(plate(20, 18, 10.5, -1));
  const d = decal('chassis', 20, 18, 'top', { alpha: true });
  d.position.set(0, 10.66, -1);
  g.add(d);
  return g;
}

function motor(s) {
  const g = new THREE.Group();
  const y = 3.25, z = -5;
  const steel = mat('#c4ccd8', { r: 0.25, m: 0.9 });
  const gear = mat('#9aa6b8', { r: 0.35, m: 0.85 });
  g.add(cyl(1.25, 2.2, gear, 'x', s * 6.2, y, z));            // hộp số
  g.add(cyl(1.2, 3.8, steel, 'x', s * 3.2, y, z));            // thân động cơ 370
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.215, 1.215, 2.2, 40, 1, true), decalMat('motorLabel', { alpha: true }));
  label.rotation.set(s * 0.6, 0, Math.PI / 2);
  label.position.set(s * 3.4, y, z);
  label.castShadow = true;
  g.add(label);                                                // nhãn dán
  g.add(cyl(0.9, 0.4, mat('#2b2f38', { r: 0.6 }), 'x', s * 1.15, y, z)); // nắp sau
  g.add(cyl(0.2, 1.4, steel, 'x', s * 7.9, y, z, 12));        // trục D4
  const tab = mat('#d9a441', { m: 0.8, r: 0.3 });
  g.add(box(0.15, 0.5, 0.3, tab, s * 0.85, y + 0.45, z));    // cực +
  g.add(box(0.15, 0.5, 0.3, tab, s * 0.85, y - 0.45, z));    // cực −
  // Gá chữ L
  const alu = mat('#8792a6', { r: 0.4, m: 0.7 });
  g.add(box(0.25, 3.4, 3.2, alu, s * 7.45, 3.4, z));
  g.add(box(2.2, 0.25, 3.2, alu, s * 6.45, 4.72, z));
  return g;
}

function wheel(s) {
  const g = new THREE.Group();
  const pivot = new THREE.Group(); // tâm bánh, để quay khi chạy
  pivot.position.set(s * 8.7, 3.25, -5);
  g.add(pivot);
  pivot.add(cyl(3.25, 2.6, mat('#1b1d22', { r: 0.95 }), 'x', 0, 0, 0, 48));
  // gai lốp
  const tread = mat('#30333b', { r: 0.9 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const t = box(2.5, 0.18, 0.5, tread, 0, Math.cos(a) * 3.22, Math.sin(a) * 3.22);
    t.rotation.x = -a;
    pivot.add(t);
  }
  pivot.add(cyl(1.9, 2.7, mat('#ef2c48', { r: 0.35, m: 0.3 }), 'x', 0, 0, 0, 32)); // vành đỏ
  for (let i = 0; i < 3; i++) { // nan vành để thấy bánh quay
    const sp = box(2.75, 0.35, 3.6, mat('#ffffff', { r: 0.4 }), 0, 0, 0);
    sp.rotation.x = (i / 3) * Math.PI;
    sp.scale.set(1, 1, 1);
    pivot.add(sp);
  }
  pivot.add(cyl(0.7, 2.85, mat('#e7ecf3', { r: 0.25, m: 0.9 }), 'x', 0, 0, 0, 20)); // khớp nối
  g.userData.pivot = pivot;
  return g;
}

const SCOOP_ANGLE = Math.atan2(4.7, 8); // ~30°
function scoopPoint(zFromFront) {
  // điểm trên mặt xẻng, cách mép trước zFromFront (cm theo phương z)
  const z = 10 - zFromFront;
  return new THREE.Vector3(0, 0.1 + zFromFront * (4.7 / 8) + 0.1, z);
}

function scoop() {
  const g = new THREE.Group();
  const steel = mat('#d5dce6', { r: 0.22, m: 0.95 });
  const len = Math.hypot(4.7, 8);
  const blade = box(20, 0.15, len, steel, 0, 2.45, 6);
  blade.rotation.x = SCOOP_ANGLE;
  g.add(edges(blade, '#ff2e4d', 0.5));
  // gân gia cố + giá bắt vào khung
  const dark = mat('#4a5466', { r: 0.4, m: 0.8 });
  g.add(box(19, 0.5, 0.6, dark, 0, 4.6, 2.3));
  for (const x of [-9.6, 9.6]) {
    const side = new THREE.Shape();
    side.moveTo(0, 0); side.lineTo(8, 0); side.lineTo(0, 4.7); side.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(side, { depth: 0.15, bevelEnabled: false });
    const m = new THREE.Mesh(geo, steel);
    m.rotation.y = -Math.PI / 2;
    m.position.set(x + 0.075, 0.1, 2);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

function tcrt(s) {
  const g = new THREE.Group();
  const p = scoopPoint(2.2);
  const holder = new THREE.Group();
  holder.position.set(s * 6.8, p.y, p.z);
  holder.rotation.x = SCOOP_ANGLE;
  holder.add(box(1.4, 0.15, 3.2, mat('#1f3e8c', { r: 0.5 }), 0, 0.12, 0));
  const td = decal('tcrt', 1.4, 3.2);
  td.position.set(0, 0.2, 0);
  holder.add(td);
  holder.add(box(1.0, 0.5, 0.55, mat('#111318', { r: 0.6 }), 0, 0.45, 1.1));
  holder.add(cyl(0.22, 0.35, mat('#3a6bff', { r: 0.3 }), 'y', -0.25, 0.75, 1.1, 12));
  holder.add(cyl(0.22, 0.35, mat('#0b0c10', { r: 0.3 }), 'y', 0.25, 0.75, 1.1, 12));
  holder.add(box(0.5, 0.45, 0.5, mat('#2d62ff', { r: 0.4 }), 0, 0.4, -0.6));
  holder.add(box(0.7, 0.18, 0.18, mat('#ffc23c', { emissive: '#ffc23c', ei: 0.6 }), 0, 0.25, -1.3)); // LED báo
  g.add(holder);
  return g;
}

function hcsr04(s) {
  const g = new THREE.Group();
  const h = new THREE.Group();
  h.position.set(s * 5, 12, 7.2);
  h.rotation.y = s * 0.18;
  h.add(box(4.5, 2.0, 0.15, mat('#1e56c8', { r: 0.45 }), 0, 0, 0));
  const hd = decal('hcsr04', 4.5, 2.0, 'front');
  hd.position.set(0, 0, 0.08);
  h.add(hd);
  const can = mat('#d5dbe5', { r: 0.25, m: 0.9 });
  const mesh = mat('#22262e', { r: 0.9 });
  for (const dx of [-1.3, 1.3]) {
    h.add(cyl(0.8, 1.2, can, 'z', dx, 0, 0.65));
    h.add(cyl(0.68, 0.05, mesh, 'z', dx, 0, 1.27));
  }
  h.add(box(0.4, 0.4, 0.4, mat('#c0c6d0', { m: 0.8, r: 0.3 }), 0, 0.6, 0.25)); // thạch anh
  h.add(box(1.0, 0.25, 0.25, mat('#111'), 0, -1.1, -0.15)); // header
  // gá
  h.add(box(4.5, 0.2, 1.4, mat('#8792a6', { m: 0.7, r: 0.4 }), 0, -1.1, -0.6));
  g.add(h);
  return g;
}

function nano() {
  const g = new THREE.Group();
  const x = 0, y = 10.65, z = 3.5;
  g.add(box(3.6, 0.85, 4.8, mat('#eef2f7', { r: 0.7 }), x, y + 0.43, z)); // breadboard mini
  const pcb = box(1.8, 0.15, 4.3, mat('#1867d8', { r: 0.4 }), x, y + 1.45, z);
  g.add(edges(pcb, '#00e5ff', 0.9));
  const nd = decal('nano', 1.8, 4.3);
  nd.position.set(x, y + 1.53, z);
  g.add(nd);
  g.add(box(0.15, 0.6, 4.0, mat('#14161b'), x - 0.75, y + 1.1, z));
  g.add(box(0.15, 0.6, 4.0, mat('#14161b'), x + 0.75, y + 1.1, z));
  const chip = box(0.7, 0.12, 0.7, mat('#0c0d10', { r: 0.4 }), x, y + 1.58, z + 0.3);
  chip.rotation.y = Math.PI / 4;
  g.add(chip);
  g.add(box(0.8, 0.4, 0.9, mat('#d7dde6', { m: 0.9, r: 0.25 }), x, y + 1.7, z - 2.05)); // mini USB
  g.add(box(0.3, 0.12, 0.3, mat('#00e5ff', { emissive: '#00e5ff', ei: 1.2 }), x + 0.45, y + 1.58, z - 1.1)); // LED
  return g;
}

function l298n() {
  const g = new THREE.Group();
  const x = 0, y = 10.65, z = -5;
  const pcb = box(4.3, 0.15, 4.3, mat('#c3122f', { r: 0.4 }), x, y + 0.25, z);
  g.add(edges(pcb, '#ff6b81', 0.9));
  const ld = decal('l298n', 4.3, 4.3);
  ld.position.set(x, y + 0.33, z);
  g.add(ld);
  // tản nhiệt có cánh
  const sink = mat('#16181d', { r: 0.4, m: 0.6 });
  g.add(box(2.4, 0.4, 1.4, sink, x, y + 0.55, z - 0.6));
  for (let i = 0; i < 7; i++) g.add(box(0.12, 2.3, 1.4, sink, x - 1.1 + i * 0.37, y + 1.8, z - 0.6));
  g.add(box(1.6, 1.0, 0.3, mat('#2a2d33'), x, y + 0.9, z + 0.25)); // IC L298
  // cầu đấu xanh
  const term = mat('#1a8cff', { r: 0.5 });
  g.add(box(1.6, 1.0, 0.8, term, x, y + 0.8, z + 1.75));        // 12V GND 5V
  g.add(box(0.8, 1.0, 1.0, term, x - 1.75, y + 0.8, z + 0.6));  // OUT1/2
  g.add(box(0.8, 1.0, 1.0, term, x + 1.75, y + 0.8, z + 0.6));  // OUT3/4
  g.add(box(1.8, 0.6, 0.25, mat('#111'), x + 0.9, y + 0.6, z - 2.0)); // header IN
  return g;
}

function battery() {
  const g = new THREE.Group();
  const y = 6.4, z = 0.8;
  g.add(box(10, 2.4, 3.4, mat('#262b36', { r: 0.6 }), 0, y, z));
  g.add(box(6, 2.46, 3.46, mat('#ffc23c', { r: 0.5 }), 0.8, y, z));     // nhãn
  const bt = decal('batteryTop', 6, 3.46);
  bt.position.set(0.8, y + 1.235, z);
  g.add(bt);
  for (const sgn of [1, -1]) {
    const bf = decal('batteryFront', 6, 2.46, 'front');
    bf.position.set(0.8, y, z + sgn * 1.735);
    if (sgn < 0) bf.rotation.y = Math.PI;
    g.add(bf);
  }
  g.add(box(1.8, 2.5, 3.5, mat('#11141a', { r: 0.6 }), -2.6, y, z));     // dải đen
  g.add(box(1.2, 0.8, 1.6, mat('#ffc23c', { r: 0.5, m: 0.1 }), -6.2, y - 0.6, z)); // XT60
  g.add(cyl(0.18, 1.2, mat('#ff2e4d'), 'x', -5.3, y - 0.4, z + 0.35, 10));
  g.add(cyl(0.18, 1.2, mat('#101216'), 'x', -5.3, y - 0.8, z - 0.35, 10));
  return g;
}

function lm2596() {
  const g = new THREE.Group();
  const x = -6.2, y = 10.65, z = 0;
  const pcb = box(2.1, 0.15, 4.3, mat('#2453c9', { r: 0.45 }), x, y + 0.25, z);
  g.add(edges(pcb, '#8fb0ff', 0.8));
  const sd = decal('lm2596', 2.1, 4.3);
  sd.position.set(x, y + 0.33, z);
  g.add(sd);
  g.add(cyl(0.65, 0.7, mat('#15171c', { r: 0.7 }), 'y', x, y + 0.7, z + 0.2));     // cuộn cảm
  g.add(cyl(0.4, 1.1, mat('#1d1f26', { r: 0.5 }), 'y', x - 0.5, y + 0.9, z - 1.5)); // tụ vào
  g.add(cyl(0.4, 1.1, mat('#1d1f26', { r: 0.5 }), 'y', x + 0.5, y + 0.9, z + 1.6)); // tụ ra
  g.add(box(0.5, 0.9, 0.9, mat('#3a6bff'), x + 0.55, y + 0.75, z - 1.1));         // biến trở
  g.add(cyl(0.12, 0.12, mat('#ffc23c', { m: 0.9, r: 0.3 }), 'y', x + 0.55, y + 1.25, z - 1.1, 10));
  return g;
}

function powerSwitch() {
  const g = new THREE.Group();
  const x = 6.5, y = 10.65, z = -8.2;
  g.add(box(1.6, 1.1, 2.2, mat('#121419', { r: 0.6 }), x, y + 0.7, z));
  const rocker = box(1.2, 0.5, 1.6, mat('#ff2e4d', { r: 0.4, emissive: '#ff2e4d', ei: 0.15 }), x, y + 1.4, z);
  rocker.rotation.x = 0.18;
  g.add(rocker);
  return g;
}

function startButton() {
  const g = new THREE.Group();
  const x = -6.5, y = 10.65, z = -8.2;
  g.add(box(2.4, 0.15, 2.4, mat('#1f3e8c', { r: 0.5 }), x, y + 0.25, z));          // mạch nhỏ
  g.add(box(1.6, 0.6, 1.6, mat('#16181d', { r: 0.6 }), x, y + 0.6, z));             // đế nút
  const cap = cyl(0.62, 0.7, mat('#ef2c48', { r: 0.35, emissive: '#ef2c48', ei: 0.15 }), 'y', x, y + 1.2, z, 28);
  g.add(cap);
  g.userData.cap = cap;
  g.add(box(0.3, 0.12, 0.3, mat('#00c2dd', { emissive: '#00c2dd', ei: 0.9 }), x + 0.8, y + 0.4, z + 0.8)); // LED
  return g;
}

// ---------- Lắp ráp ----------

export function createRobot() {
  const root = new THREE.Group();
  const pieces = []; // { group, id, explode }

  function add(id, group, explode) {
    group.userData.partId = id;
    group.traverse((o) => { o.userData.partId = id; });
    root.add(group);
    pieces.push({ id, group, explode: new THREE.Vector3(...explode) });
  }

  add('chassis', chassisBottom(), [0, 0, 0]);
  add('chassis', chassisTop(), [0, 6, 0]);
  add('battery', battery(), [0, 3, -1]);
  for (const s of [-1, 1]) {
    add('motor', motor(s), [s * 4.5, 0, -3]);
    add('wheel', wheel(s), [s * 10, 0, -3]);
    add('tcrt', tcrt(s), [s * 3, 2.5, 9]);
    add('hcsr04', hcsr04(s), [s * 3, 13, 7]);
  }
  add('scoop', scoop(), [0, 0, 7]);
  add('l298n', l298n(), [0, 12, -4]);
  add('nano', nano(), [0, 12, 2]);
  add('lm2596', lm2596(), [-5, 12, 1]);
  add('switch', powerSwitch(), [5, 12, -3]);
  const btn = startButton();
  add('button', btn, [-5, 12, -3]);
  const wheels = pieces.filter((p) => p.id === 'wheel').map((p) => p.group.userData.pivot); // [trái, phải]

  // Lưu trạng thái gốc của vật liệu để làm mờ / phát sáng
  const mats = [];
  root.traverse((o) => {
    if (!o.material) return;
    const m = o.material;
    m.userData.baseOpacity = m.opacity;
    m.userData.baseTransparent = m.transparent;
    m.userData.baseEmissive = m.emissive ? m.emissive.clone() : null;
    m.userData.baseEI = m.emissiveIntensity ?? 1;
    mats.push({ m, id: o.userData.partId, edge: !!o.userData.isEdge });
  });

  // Viền sáng quanh linh kiện được chọn: bản sao phóng nhẹ, chỉ vẽ mặt sau
  const hullMats = {};
  for (const p of pieces) {
    if (!hullMats[p.id]) {
      hullMats[p.id] = new THREE.MeshBasicMaterial({ color: CYAN, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false });
    }
    const meshes = [];
    p.group.traverse((o) => {
      if (o.isMesh && !o.userData.isEdge && o.geometry.type !== 'PlaneGeometry') meshes.push(o);
    });
    for (const o of meshes) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = Math.max(o.geometry.boundingSphere.radius, 0.25);
      const hull = new THREE.Mesh(o.geometry, hullMats[p.id]);
      hull.scale.setScalar(1 + 0.22 / r);
      hull.raycast = () => {};
      hull.visible = false;
      hull.renderOrder = -1;
      hull.userData.partId = p.id;
      o.add(hull);
    }
  }
  const hullsById = {};
  root.traverse((o) => {
    if (o.isMesh && hullMats[o.userData.partId] === o.material) (hullsById[o.userData.partId] ||= []).push(o);
  });

  const state = {}; // id -> { dim, glow }
  for (const p of pieces) state[p.id] = { dim: 0, glow: 0 };

  let focus = null; // mảng id hoặc null
  let hover = null;
  let explodeT = 0;

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const api = {
    root,
    ids: [...new Set(pieces.map((p) => p.id))],

    setExplode(t) {
      explodeT = THREE.MathUtils.clamp(t, 0, 1);
      const e = ease(explodeT);
      for (const p of pieces) p.group.position.copy(p.explode).multiplyScalar(e);
    },
    getExplode: () => explodeT,

    // quay bánh (rad) và nhấn nút START
    spinWheels(dl, dr) { wheels[0].rotation.x += dl; wheels[1].rotation.x += dr; },
    pressButton(down) { btn.userData.cap.position.y = 10.65 + (down ? 0.95 : 1.2); },

    setFocus(ids) { focus = ids && ids.length ? ids : null; },
    setHover(id) { hover = id; },

    // gọi mỗi khung hình
    update(dt, time = 0) {
      const k = 1 - Math.pow(0.0005, dt);
      for (const id in state) {
        const s = state[id];
        const inFocus = focus && focus.includes(id);
        const tDim = focus && !inFocus ? 1 : 0;
        const tGlow = inFocus ? 1 : hover === id ? 0.6 : 0;
        s.dim += (tDim - s.dim) * k;
        s.glow += (tGlow - s.glow) * k;
      }
      const pulse = 0.75 + 0.25 * Math.sin(time * 4);
      for (const { m, id, edge } of mats) {
        const s = state[id];
        const op = m.userData.baseOpacity * (1 - 0.9 * s.dim);
        m.opacity = op;
        const tr = m.userData.baseTransparent || op < 0.999;
        if (tr !== m.transparent) { m.transparent = tr; m.needsUpdate = true; }
        m.depthWrite = op > 0.6;
        if (!edge && m.userData.baseEmissive) {
          // giữ màu thật, chỉ ửng nhẹ — độ "đậm" đến từ viền và phần còn lại mờ đi
          m.emissive.copy(m.userData.baseEmissive).lerp(CYAN, Math.min(1, s.glow * 0.1 * pulse));
          m.emissiveIntensity = THREE.MathUtils.lerp(m.userData.baseEI, 0.6, s.glow);
        }
      }
      // viền sáng đậm cho linh kiện được chọn (rê chuột: nhạt hơn)
      for (const id in hullMats) {
        const g = state[id].glow;
        hullMats[id].opacity = Math.min(1, g * (0.8 + 0.2 * pulse));
        const vis = g > 0.02;
        for (const h of hullsById[id] || []) h.visible = vis;
      }
    },

    // tìm id linh kiện từ raycaster
    pick(raycaster) {
      const hits = raycaster.intersectObject(root, true);
      for (const h of hits) {
        const id = h.object.userData.partId;
        if (!id) continue;
        // bỏ qua linh kiện đang bị làm mờ nhiều
        if (focus && !focus.includes(id) && state[id].dim > 0.5) continue;
        return id;
      }
      return null;
    },

    // hộp bao (theo vị trí hiện tại) của một nhóm linh kiện
    bounds(ids) {
      const b = new THREE.Box3();
      root.updateMatrixWorld(true);
      for (const p of pieces) if (!ids || ids.includes(p.id)) b.expandByObject(p.group);
      return b;
    },

    // hộp bao khi tách rời ở mức t (không đổi vị trí thật)
    boundsAt(ids, t) {
      const prev = explodeT;
      api.setExplode(t);
      const b = api.bounds(ids);
      api.setExplode(prev);
      return b;
    },
  };
  api.setExplode(0);
  return api;
}

// ---------- Cảnh dùng chung ----------

export function createStage(canvas, { ring = true, bench = false, fog = '#f7f2e9' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0); // trong suốt để thấy nền lưới CSS
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(fog, bench ? 95 : 160, bench ? 230 : 380); // bàn: xa tối dần
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
  camera.position.set(38, 30, 42);

  scene.add(new THREE.HemisphereLight('#ffffff', '#e6d9c3', 1.0));
  const key = new THREE.DirectionalLight('#fff6ea', 2.4);
  key.position.set(25, 50, 30);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 140 });
  key.shadow.bias = -0.0005;
  key.shadow.radius = 5;
  scene.add(key);
  const rimC = new THREE.PointLight('#00c2dd', 500, 120, 1.6);
  rimC.position.set(-30, 18, -25);
  scene.add(rimC);
  const rimR = new THREE.PointLight('#ef2c48', 380, 120, 1.6);
  rimR.position.set(30, 10, -30);
  scene.add(rimR);

  // Nền: chỉ hứng bóng (nền lưới là CSS phía sau)
  const floor = new THREE.Group();
  if (bench) {
    floor.add(createBench()); // bàn gỗ + thảm cắt + đồ nghề
  } else {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.61;
    ground.receiveShadow = true;
    floor.add(ground);
  }
  if (ring) {
    // Sàn đấu Ø77 cm, viền trắng 2,5 cm (tông sáng cho hợp nền giấy)
    const dohyo = new THREE.Mesh(
      new THREE.CylinderGeometry(38.5, 38.5, 0.6, 96),
      new THREE.MeshStandardMaterial({ color: '#e4dccd', roughness: 0.9 })
    );
    dohyo.position.y = -0.3;
    dohyo.receiveShadow = true;
    floor.add(dohyo);
    const edge = new THREE.Mesh(
      new THREE.RingGeometry(36, 38.5, 96),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })
    );
    edge.rotation.x = -Math.PI / 2;
    edge.position.y = 0.01;
    edge.receiveShadow = true;
    floor.add(edge);
    for (const r of [36, 38.5]) {
      const pts = [];
      for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.03, Math.sin(a) * r)); }
      floor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#3a3f4a', transparent: true, opacity: 0.55 })));
    }
    // vạch xuất phát (shikiri) cyan / đỏ
    for (const [z, c] of [[-22, '#00c2dd'], [22, '#ef2c48']]) {
      const sl = new THREE.Mesh(new THREE.PlaneGeometry(20, 1), new THREE.MeshBasicMaterial({ color: c }));
      sl.rotation.x = -Math.PI / 2;
      sl.position.set(0, 0.02, z);
      floor.add(sl);
    }
  }
  scene.add(floor);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  return { renderer, scene, camera, floor, resize };
}
