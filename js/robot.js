// Mô hình 3D robot sumo dựng bằng hình khối (đơn vị: cm, 1 đơn vị = 1 cm).
// Trục: x = trái/phải, y = lên, z = phía trước (xẻng ở +z).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

// Khối bo góc nhẹ: cạnh bắt sáng như vật thật (không còn góc sắc kiểu "hộp")
function phys(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: o.r ?? 0.3, metalness: o.m ?? 0,
    clearcoat: o.cc ?? 0.6, clearcoatRoughness: o.ccr ?? 0.25,
    transparent: o.opacity !== undefined, opacity: o.opacity ?? 1,
    emissive: 0x000000,
  });
}

// Gộp nhiều khối nhỏ (chân header, linh kiện SMD…) thành 1 mesh cho nhẹ
function merged(parts, material) {
  const geos = parts.map(([w, h, d, x, y, z, ry = 0]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return g;
  });
  const m = new THREE.Mesh(mergeGeometries(geos), material);
  m.castShadow = true;
  m.userData.noHull = true; // chi tiết nhỏ: không vẽ viền chọn
  return m;
}

// Tấm phẳng bo góc (theo mặt x–z), dày t, đặt mặt trên tại y
function roundPlate(w, d, t, radius, material) {
  const s = new THREE.Shape();
  const x0 = -w / 2, z0 = -d / 2, r = radius;
  s.moveTo(x0 + r, z0);
  s.lineTo(x0 + w - r, z0); s.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + r);
  s.lineTo(x0 + w, z0 + d - r); s.quadraticCurveTo(x0 + w, z0 + d, x0 + w - r, z0 + d);
  s.lineTo(x0 + r, z0 + d); s.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r);
  s.lineTo(x0, z0 + r); s.quadraticCurveTo(x0, z0, x0 + r, z0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8 });
  geo.rotateX(Math.PI / 2);          // nằm ngang, mặt trên ở y = 0, dày xuống −t
  geo.translate(0, 0, 0);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const r = Math.min(0.12, Math.min(w, h, d) * 0.22);
  const geo = r > 0.02 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function sbox(w, h, d, material, x = 0, y = 0, z = 0) {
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
    new THREE.EdgesGeometry(mesh.geometry, 35),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  l.raycast = () => {};
  l.userData.isEdge = true;
  mesh.add(l);
  return mesh;
}

// ---------- Từng linh kiện ----------

// Mica trong 3 mm: bo góc R1, bóng, hơi ngả xanh ở mép
const ACRYLIC = () => phys('#cfe9ee', { r: 0.06, cc: 1, ccr: 0.04, opacity: 0.5 });
function plate(w, d, y, z = 0) {
  const m = roundPlate(w, d, 0.3, 1.0, ACRYLIC());
  m.position.set(0, y + 0.15, z);
  return edges(m, '#5fb3c2', 0.55);
}

const STANDOFFS = [[-9.2, -9.2], [9.2, -9.2], [-9.2, 7.2], [9.2, 7.2]];
function screwHead(x, y, z, up = 1) {
  const g = new THREE.Group();
  const head = cyl(0.34, 0.2, mat('#1d2027', { r: 0.35, m: 0.85 }), 'y', x, y + up * 0.1, z, 20);
  g.add(head);
  g.add(box(0.36, 0.06, 0.1, mat('#08090b', { r: 0.8 }), x, y + up * 0.2, z)); // rãnh lục giác (giả)
  return g;
}

function chassisBottom() {
  const g = new THREE.Group();
  g.add(plate(19.4, 19.4, 5));
  const brass = mat('#d1ae5a', { r: 0.28, m: 0.9 });
  for (const [x, z] of STANDOFFS) {
    const st = cyl(0.34, 5.2, brass, 'y', x, 7.75, z, 6); // cột đồng lục giác M3
    st.rotation.y = Math.PI / 6;
    g.add(st);
    g.add(screwHead(x, 4.85, z, -1));                      // ốc dưới đáy
  }
  return g;
}

function chassisTop() {
  const g = new THREE.Group();
  g.add(plate(19.4, 17.4, 10.5, -0.8));
  const d = decal('chassis', 19.4, 17.4, 'top', { alpha: true });
  d.position.set(0, 10.66, -0.8);
  g.add(d);
  for (const [x, z] of STANDOFFS) g.add(screwHead(x, 10.65, z));
  return g;
}

function motor(s) {
  const g = new THREE.Group();
  const y = 3.25, z = -5;
  const steel = mat('#c4ccd8', { r: 0.25, m: 0.9 });
  const gear = mat('#9aa6b8', { r: 0.35, m: 0.85 });
  g.add(cyl(1.25, 2.2, gear, 'x', s * 6.2, y, z, 48));        // hộp số
  for (const dx of [5.35, 6.2, 7.05]) g.add(cyl(1.29, 0.12, steel, 'x', s * dx, y, z, 48)); // vòng ghép hộp số
  for (const [dy, dz] of [[0.75, 0.75], [-0.75, -0.75]]) g.add(cyl(0.16, 0.12, mat('#1d2027', { m: 0.8, r: 0.35 }), 'x', s * 7.62, y + dy, z + dz, 12)); // ốc M3 gá
  g.add(cyl(1.2, 3.8, steel, 'x', s * 3.2, y, z, 48));        // thân động cơ 370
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
  // lốp cao su: tiện theo biên dạng có vai bo tròn
  const prof = [[1.9, -1.3], [2.85, -1.3], [3.12, -1.2], [3.25, -0.95], [3.25, 0.95], [3.12, 1.2], [2.85, 1.3], [1.9, 1.3]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), mat('#1a1c20', { r: 0.92 }));
  tire.geometry.computeVertexNormals();
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = tire.receiveShadow = true;
  pivot.add(tire);
  // gai lốp chữ V
  const lugs = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    for (const dx of [-0.52, 0.52]) {
      const g2 = new THREE.BoxGeometry(0.95, 0.14, 0.38);
      g2.rotateY(dx < 0 ? 0.4 : -0.4);
      g2.translate(dx, 3.27, 0);
      g2.rotateX(a);
      lugs.push(g2);
    }
  }
  const tread = new THREE.Mesh(mergeGeometries(lugs), mat('#22252b', { r: 0.9 }));
  tread.castShadow = true;
  tread.userData.noHull = true;
  pivot.add(tread);
  const rimMat = mat('#ef2c48', { r: 0.32, m: 0.35 });
  pivot.add(cyl(1.92, 2.5, rimMat, 'x', 0, 0, 0, 48));                            // vành
  pivot.add(cyl(1.72, 0.06, mat('#3a0c14', { r: 0.6 }), 'x', s * 1.27, 0, 0, 40)); // lòng vành tối
  for (let i = 0; i < 5; i++) {                                                     // 5 nan
    const sp = new THREE.Group();
    sp.rotation.x = (i / 5) * Math.PI * 2;
    sp.add(box(0.22, 1.25, 0.42, rimMat, s * 1.3, 1.05, 0));
    pivot.add(sp);
  }
  pivot.add(cyl(0.62, 0.3, mat('#e7ecf3', { r: 0.22, m: 0.95 }), 'x', s * 1.38, 0, 0, 24)); // moay-ơ
  pivot.add(cyl(0.26, 0.12, mat('#1d2027', { r: 0.35, m: 0.8 }), 'x', s * 1.58, 0, 0, 6)); // ốc lục giác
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
  h.position.set(s * 5, 11.9, 8.2);
  h.rotation.y = s * 0.1;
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
  const pins = [];
  for (const px of [-0.75, 0.75]) for (let i = 0; i < 15; i++) pins.push([0.09, 0.22, 0.09, x + px, y + 1.6, z - 1.78 + i * 0.254]);
  g.add(merged(pins, mat('#e2b85a', { m: 1, r: 0.25 })));
  g.add(merged([[0.25, 0.1, 0.35, x - 0.45, y + 1.56, z + 1.4], [0.25, 0.1, 0.35, x + 0.45, y + 1.56, z + 1.4], [0.35, 0.1, 0.2, x - 0.4, y + 1.56, z - 0.9]], mat('#26282e', { r: 0.5 }))); // linh kiện dán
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
  const screws = [];
  for (const i of [-0.5, 0, 0.5]) screws.push([0.32, 0.06, 0.32, x + i, y + 1.31, z + 1.75]);
  for (const sx of [-1, 1]) for (const i of [-0.25, 0.25]) screws.push([0.32, 0.06, 0.32, x + sx * 1.75, y + 1.31, z + 0.6 + i]);
  g.add(merged(screws, mat('#cfd6df', { m: 0.95, r: 0.3 })));
  for (const [cx, cz] of [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]]) g.add(screwHead(x + cx, y + 0.32, z + cz));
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
  const x = 6.5, y = 10.65, z = -7.6;
  const gold = mat('#d9a441', { m: 0.85, r: 0.3 });
  for (const dz of [-0.55, 0.55]) g.add(box(0.15, 1.1, 0.45, gold, x, y + 0.6, z + dz)); // chân hàn
  g.add(box(1.5, 2.6, 2.0, mat('#121419', { r: 0.6 }), x, y + 2.45, z));               // thân
  g.add(box(1.9, 0.16, 2.4, mat('#17191e', { r: 0.45 }), x, SHELL_TOP + 0.08, z));     // viền mặt
  const rocker = box(1.2, 0.45, 1.7, mat('#ff2e4d', { r: 0.4, emissive: '#ff2e4d', ei: 0.15 }), x, SHELL_TOP + 0.35, z);
  rocker.rotation.x = 0.18;
  g.add(rocker);
  return g;
}

function startButton() {
  const g = new THREE.Group();
  const x = -6.5, y = 10.65, z = -7.6;
  g.add(box(2.4, 0.15, 2.4, mat('#1f3e8c', { r: 0.5 }), x, y + 0.25, z));          // mạch nhỏ
  g.add(cyl(0.72, SHELL_TOP - y - 0.3, mat('#16181d', { r: 0.6 }), 'y', x, (y + 0.3 + SHELL_TOP) / 2, z, 28)); // thân nút gắn vỏ
  g.add(cyl(0.95, 0.15, mat('#dfe5ec', { r: 0.2, m: 0.95 }), 'y', x, SHELL_TOP + 0.075, z, 36));               // vành inox
  const cap = cyl(0.68, 0.5, mat('#ef2c48', { r: 0.3, emissive: '#ef2c48', ei: 0.15 }), 'y', x, CAP_UP, z, 32);
  g.add(cap);
  g.userData.cap = cap;
  g.add(box(0.3, 0.12, 0.3, mat('#00c2dd', { emissive: '#00c2dd', ei: 0.9 }), x + 0.8, y + 0.4, z + 0.8)); // LED
  return g;
}

// ---------- Vỏ kín ----------
// Vỏ ngoài 20×20 cm: nắp trên có lỗ cho công tắc + nút START, mặt trước tối có 2 "mắt"
// HC-SR04, hai hông khoét hốc bánh. Mở ra (nhấc lên + nghiêng) khi tháo rời hoặc chọn linh kiện.
const SHELL_TOP = 14.4, SHELL_T = 0.28, DECK = 5.3;
const CAP_UP = SHELL_TOP + 0.4;
const FRONT_H = 12.95, CHAMFER_Z = 6.2, REAR_H = 13.2, REAR_Z = -8.8;
const EYES = [-6.42, -3.84, 3.84, 6.42];

function extrude(shape, depth, material) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 24 });
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function logoTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.font = '600 150px Lexend, "Nunito", system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(20,22,28,0.82)';
  g.fillText('SUMO', 400, 132);
  g.fillStyle = '#ff2e4d';
  g.fillText('3D', 760, 132);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function shell() {
  const g = new THREE.Group();
  const body = phys('#f4f5f7', { r: 0.34, cc: 0.7, ccr: 0.18 });   // nhựa trắng sơn bóng
  const dark = phys('#1a1d23', { r: 0.28, cc: 1, ccr: 0.08 });     // mặt trước kính khói
  const red = mat('#ff2e4d', { r: 0.4, m: 0.1 });
  const inner = 10 - SHELL_T;

  // hai hông (khoét hốc bánh)
  const a0 = Math.asin((DECK - 3.25) / 3.9);
  const dz = 3.9 * Math.cos(a0);
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(10, DECK);
    sh.lineTo(10, FRONT_H);
    sh.lineTo(CHAMFER_Z, SHELL_TOP);
    sh.lineTo(REAR_Z, SHELL_TOP);
    sh.lineTo(-10, REAR_H);
    sh.lineTo(-10, DECK);
    sh.lineTo(-5 - dz, DECK);
    sh.absarc(-5, 3.25, 3.9, Math.PI - a0, a0, true);
    sh.lineTo(10, DECK);
    const m = extrude(sh, SHELL_T, body);
    m.rotation.y = -Math.PI / 2;
    m.position.x = sx > 0 ? 10 : -inner;
    g.add(m);
    // viền cyan mảnh + nẹp đỏ quanh hốc bánh
    g.add(box(0.05, 0.12, 14.6, mat('#00c2dd', { emissive: '#00e5ff', ei: 0.5 }), sx * 10.03, 12.75, -1.4));
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.09, 8, 40, Math.PI - 2 * a0), red);
    arch.rotation.set(0, sx * Math.PI / 2, a0);
    arch.position.set(sx * 10.02, 3.25, -5);
    g.add(arch);
  }

  // nắp trên có lỗ
  const top = new THREE.Shape();
  top.moveTo(-inner, REAR_Z); top.lineTo(inner, REAR_Z); top.lineTo(inner, CHAMFER_Z); top.lineTo(-inner, CHAMFER_Z); top.lineTo(-inner, REAR_Z);
  const hb = new THREE.Path(); hb.absarc(-6.5, -7.6, 0.8, 0, Math.PI * 2, true); top.holes.push(hb);
  const hs = new THREE.Path(); hs.moveTo(5.72, -8.65); hs.lineTo(5.72, -6.55); hs.lineTo(7.28, -6.55); hs.lineTo(7.28, -8.65); hs.lineTo(5.72, -8.65); top.holes.push(hs);
  const tm = extrude(top, SHELL_T, body);
  tm.rotation.x = Math.PI / 2;
  tm.position.y = SHELL_TOP;
  g.add(tm);

  // mặt vát trước / sau: tấm nối từ (z1,y1) tới (z2,y2), dày vào trong
  const bevelPanel = (z1, y1, z2, y2, material) => {
    const dz = z2 - z1, dy = y2 - y1, len = Math.hypot(dz, dy);
    const phi = Math.atan2(-dy, dz);
    const m = box(inner * 2, SHELL_T, len + 0.06, material);
    m.rotation.x = phi;
    m.position.set(0, (y1 + y2) / 2 - Math.cos(phi) * SHELL_T / 2, (z1 + z2) / 2 - Math.sin(phi) * SHELL_T / 2);
    return m;
  };
  g.add(bevelPanel(CHAMFER_Z, SHELL_TOP, 10, FRONT_H, body));
  g.add(bevelPanel(-10, REAR_H, REAR_Z, SHELL_TOP, body));

  // mặt trước tối, 4 lỗ cho mắt siêu âm
  const fr = new THREE.Shape();
  fr.moveTo(-inner, DECK); fr.lineTo(inner, DECK); fr.lineTo(inner, FRONT_H); fr.lineTo(-inner, FRONT_H); fr.lineTo(-inner, DECK);
  for (const ex of EYES) { const h = new THREE.Path(); h.absarc(ex, 11.9, 0.84, 0, Math.PI * 2, true); fr.holes.push(h); }
  const fm = extrude(fr, SHELL_T, dark);
  fm.position.z = inner;
  g.add(fm);
  for (const ex of EYES) {                                                     // vành mắt
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 10, 36), mat('#dfe5ec', { r: 0.2, m: 0.95 }));
    ring.position.set(ex, 11.9, 10.04);
    g.add(ring);
  }
  g.add(box(inner * 2, 0.7, 0.1, red, 0, DECK + 0.45, 10.04));                 // dải đỏ cản trước
  // khe tản nhiệt hai bên mặt trước
  g.add(merged(Array.from({ length: 5 }, (_, i) => [3.2, 0.12, 0.06, 0, 7.2 + i * 0.45, 10.02]), mat('#0d0f12', { r: 0.7 })));

  // mặt sau
  g.add(box(inner * 2, REAR_H - DECK, SHELL_T, body, 0, (DECK + REAR_H) / 2, -inner - SHELL_T / 2));
  g.add(merged(Array.from({ length: 6 }, (_, i) => [0.14, 3.2, 0.06, -3.75 + i * 1.5, 9.4, -10.03]), mat('#2a2e36', { r: 0.7 }))); // khe gió sau

  // ốc nắp + logo
  for (const [x, z] of [[-9.1, -8.25], [9.1, -8.25], [-9.1, 5.6], [9.1, 5.6]]) g.add(screwHead(x, SHELL_TOP, z));
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.8), new THREE.MeshStandardMaterial({ map: logoTexture(), transparent: true, roughness: 0.5 }));
  logo.rotation.x = -Math.PI / 2;
  logo.position.set(0, SHELL_TOP + 0.012, -1.6);
  g.add(logo);
  return g;
}

// ---------- Dây nối (ẩn khi tháo rời) ----------
function wires() {
  const g = new THREE.Group();
  const tube = (pts, color, r = 0.09) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 8), mat(color, { r: 0.45 }));
    m.castShadow = true;
    g.add(m);
  };
  // động cơ → L298N OUT
  for (const s of [-1, 1]) {
    for (const [o, col] of [[0.22, '#e8283f'], [-0.22, '#1b1d22']]) {
      tube([[s * 0.85, 3.25 + o * 2, -5], [s * 1.3, 4.2, -6.6 + o], [s * 1.8, 6.5, -7.8 + o], [s * 2.4, 9.6, -7.9 + o], [s * 2.9, 11.2, -6.0 + o], [s * 2.25, 11.45, -4.4 + o]], col);
    }
  }
  // pin → công tắc
  tube([[-6.9, 5.6, 1.15], [-8.4, 6.6, -1.5], [-8.6, 9.4, -7.5], [-7.8, 11.0, -9.0], [0, 11.1, -9.1], [5.6, 11.2, -8.3], [6.5, 11.3, -7.4]], '#e8283f', 0.12);
  tube([[-6.9, 5.2, 0.45], [-8.1, 6.0, -1.8], [-8.2, 9.2, -6.2], [-6.0, 11.0, -6.4], [-1.4, 11.1, -3.2]], '#1b1d22', 0.12);
  // HC-SR04 → Nano (dây bus 4 màu)
  const bus = ['#e8283f', '#ffc23c', '#00b8d4', '#1b1d22'];
  for (const s of [-1, 1]) bus.forEach((col, i) => {
    const o = (i - 1.5) * 0.2;
    tube([[s * 5 + o, 10.9, 7.9], [s * 4.2 + o, 11.0, 6.6], [s * 2.2, 11.6 + i * 0.05, 5.8], [s * 1.05, 12.1, 4.6 + o]], col, 0.06);
  });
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
      if (o.isMesh && !o.userData.isEdge && !o.userData.noHull && o.geometry.type !== 'PlaneGeometry') meshes.push(o);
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

  // Vỏ và dây: không thuộc linh kiện nào, không bắt chuột, tự mờ / mở theo trạng thái
  const shellG = shell();
  const wireG = wires();
  const shellPivot = new THREE.Group();
  shellPivot.position.set(0, DECK, -10); // bản lề sau: nắp lật lên như capo
  shellG.position.set(0, -DECK, 10);
  shellPivot.add(shellG);
  root.add(shellPivot, wireG);
  const fadeMats = (grp) => {
    const list = [];
    grp.traverse((o) => {
      o.raycast = () => {};
      if (o.material && !list.includes(o.material)) {
        o.material.userData.baseOpacity = o.material.opacity;
        list.push(o.material);
      }
    });
    return list;
  };
  const shellMats = fadeMats(shellG);
  const wireMats = fadeMats(wireG);
  const setFade = (list, grp, f) => {
    grp.visible = f > 0.01;
    for (const m of list) {
      const op = m.userData.baseOpacity * f;
      const tr = op < 0.999 || m.userData.baseOpacity < 1;
      if (tr !== m.transparent) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = op;
      m.depthWrite = op > 0.5;
    }
    grp.traverse((o) => { if (o.isMesh) o.castShadow = f > 0.5; });
  };
  let shellT = 0;      // 0 = đóng kín, 1 = đã tách
  let shellForce = null;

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
    pressButton(down) { btn.userData.cap.position.y = down ? CAP_UP - 0.2 : CAP_UP; },

    setFocus(ids) { focus = ids && ids.length ? ids : null; },
    // ép vỏ đóng (0) / mở (1); null = tự động theo tháo rời + chọn
    setShell(v) { shellForce = v; },
    getShell: () => shellT,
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
      // vỏ: mở theo mức tháo rời (cuộn trang kéo theo) hoặc khi đang chọn linh kiện
      const goal = shellForce ?? Math.max(THREE.MathUtils.smoothstep(explodeT, 0.0, 0.28), focus ? 1 : 0);
      shellT += (goal - shellT) * (1 - Math.pow(0.004, dt));
      if (Math.abs(goal - shellT) < 1e-4) shellT = goal;
      const se = ease(shellT);
      shellPivot.rotation.x = -0.62 * se;
      shellPivot.position.y = DECK + 16 * se;
      shellPivot.position.z = -10 - 6 * se;
      setFade(shellMats, shellG, 1 - THREE.MathUtils.smoothstep(shellT, 0.45, 1) * 0.94);
      setFade(wireMats, wireG, 1 - THREE.MathUtils.smoothstep(explodeT, 0.02, 0.15));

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

export function createStage(canvas, { ring = true, bench = false, fog = '#f7f2e9', minimal = false } = {}) {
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

  scene.add(new THREE.HemisphereLight('#ffffff', minimal ? '#dde1e6' : '#e6d9c3', 1.0));
  const key = new THREE.DirectionalLight('#fff6ea', 2.4);
  key.position.set(25, 50, 30);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 140 });
  key.shadow.bias = -0.0005;
  key.shadow.radius = 5;
  scene.add(key);
  const rimC = new THREE.PointLight('#00c2dd', minimal ? 160 : 500, 120, 1.6);
  rimC.position.set(-30, 18, -25);
  scene.add(rimC);
  const rimR = new THREE.PointLight('#ef2c48', minimal ? 110 : 380, 120, 1.6);
  rimR.position.set(30, 10, -30);
  scene.add(rimR);

  // Nền: chỉ hứng bóng (nền lưới là CSS phía sau)
  const floor = new THREE.Group();
  if (bench) {
    floor.add(createBench()); // bàn gỗ + thảm cắt + đồ nghề
  } else {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: minimal ? 0.2 : 0.16 }));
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
