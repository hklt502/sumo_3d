// Bề mặt "như ảnh thật" cho linh kiện: vẽ mạch in, chữ in lụa, nhãn dán bằng canvas.
// Nếu có ảnh chụp thật trong assets/photos/ (khai báo ở manifest.json) thì dùng ảnh thay thế.
import * as THREE from 'three';

const PX = 100; // điểm ảnh trên 1 cm

function canvasTex(wCm, hCm, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(wCm * PX);
  c.height = Math.round(hCm * PX);
  const g = c.getContext('2d');
  g.scale(PX, PX); // vẽ theo đơn vị cm
  draw(g, wCm, hCm);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- Nét vẽ dùng chung ----------
function noise(g, w, h, alpha = 0.05, n = 400) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    g.fillRect(Math.random() * w, Math.random() * h, 0.03 + Math.random() * 0.05, 0.03 + Math.random() * 0.05);
  }
}

function pcb(g, w, h, base, trace) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  // đường mạch mờ
  g.strokeStyle = trace;
  g.lineWidth = 0.05;
  g.lineCap = 'round';
  for (let i = 0; i < Math.round(w * h * 1.2); i++) {
    let x = Math.random() * w, y = Math.random() * h;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      if (Math.random() < 0.5) x += (Math.random() - 0.5) * 1.6; else y += (Math.random() - 0.5) * 1.6;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  noise(g, w, h, 0.05, w * h * 30);
  // lỗ bắt vít góc
  for (const [x, y] of [[0.3, 0.3], [w - 0.3, 0.3], [0.3, h - 0.3], [w - 0.3, h - 0.3]]) hole(g, x, y, 0.16);
}

function hole(g, x, y, r) {
  g.fillStyle = '#d8b25a';
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1a1a1a';
  g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.fill();
}

function pads(g, x0, y0, n, dx, dy, r = 0.08) {
  for (let i = 0; i < n; i++) hole(g, x0 + i * dx, y0 + i * dy, r);
}

function text(g, s, x, y, size, color = '#f4f6f8', o = {}) {
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  g.fillStyle = color;
  g.font = `${o.weight || 700} ${size}px ${o.family || 'Helvetica, Arial, sans-serif'}`;
  g.textAlign = o.align || 'center';
  g.textBaseline = 'middle';
  g.fillText(s, 0, 0);
  g.restore();
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

// ---------- Từng bề mặt ----------
// Quy ước: mặt trên nằm ngang, mép trên ảnh = phía sau robot (−z).

const DRAW = {
  // Arduino Nano 1,8 × 4,3 cm — USB ở mép trên
  nano: [1.8, 4.3, (g, w, h) => {
    pcb(g, w, h, '#1d5fb8', 'rgba(140,190,255,.22)');
    pads(g, 0.14, 0.5, 15, 0, 0.254, 0.07);
    pads(g, w - 0.14, 0.5, 15, 0, 0.254, 0.07);
    const L = ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX', 'TX'];
    const R = ['D13', '3V3', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RST', 'GND', 'VIN'];
    L.forEach((s, i) => text(g, s, 0.32, 0.5 + i * 0.254, 0.1, '#e8eef7', { align: 'left' }));
    R.forEach((s, i) => text(g, s, w - 0.32, 0.5 + i * 0.254, 0.1, '#e8eef7', { align: 'right' }));
    text(g, 'NANO', w / 2, h * 0.72, 0.26, '#ffffff', { rot: -Math.PI / 2, weight: 800 });
    text(g, 'ATmega328P', w / 2 + 0.28, h * 0.72, 0.1, '#cfe0ff', { rot: -Math.PI / 2 });
    rrect(g, w / 2 - 0.16, 1.05, 0.32, 0.2, 0.04); g.fillStyle = '#e9edf2'; g.fill(); // nút reset
  }],

  // L298N 4,3 × 4,3 cm — cầu đấu nguồn ở mép dưới (phía trước), header IN ở mép trên
  l298n: [4.3, 4.3, (g, w, h) => {
    pcb(g, w, h, '#b8122c', 'rgba(255,170,180,.2)');
    text(g, 'L298N', w / 2, 2.55, 0.34, '#ffffff', { weight: 800 });
    text(g, 'Dual H-Bridge', w / 2, 2.9, 0.16, '#ffd7dd');
    text(g, '+12V   GND   +5V', w / 2, h - 0.25, 0.16, '#ffffff');
    text(g, 'OUT1  OUT2', 0.55, 2.0, 0.14, '#ffffff', { rot: -Math.PI / 2 });
    text(g, 'OUT3  OUT4', w - 0.55, 2.0, 0.14, '#ffffff', { rot: Math.PI / 2 });
    text(g, 'ENA IN1 IN2 IN3 IN4 ENB', w / 2 + 0.9, 0.22, 0.11, '#ffffff');
    pads(g, 1.0, 0.55, 6, 0.32, 0, 0.07);
    // tụ hoá & LED vẽ phẳng
    g.fillStyle = '#16181d'; g.beginPath(); g.arc(0.9, 3.25, 0.32, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#16181d'; g.beginPath(); g.arc(w - 0.9, 3.25, 0.32, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff5a6e'; g.fillRect(w - 1.3, 2.45, 0.16, 0.1);
  }],

  // LM2596 2,1 × 4,3 cm — đầu vào ở mép trên
  lm2596: [2.1, 4.3, (g, w, h) => {
    pcb(g, w, h, '#1f4fc2', 'rgba(150,190,255,.22)');
    text(g, 'IN+   IN−', w / 2, 0.22, 0.15, '#ffffff');
    text(g, 'OUT+  OUT−', w / 2, h - 0.22, 0.15, '#ffffff');
    text(g, 'LM2596', w / 2 - 0.55, h / 2, 0.2, '#ffffff', { rot: -Math.PI / 2, weight: 800 });
    text(g, 'DC-DC 3A', w / 2 - 0.3, h / 2, 0.12, '#d4e2ff', { rot: -Math.PI / 2 });
    g.fillStyle = '#2b2d33'; g.fillRect(w / 2 + 0.25, h / 2 - 0.45, 0.55, 0.9); // IC TO-263
    pads(g, w / 2 + 0.33, h / 2 + 0.55, 3, 0.18, 0, 0.05);
  }],

  // TCRT5000 1,4 × 3,2 cm
  tcrt: [1.4, 3.2, (g, w, h) => {
    pcb(g, w, h, '#1d3f99', 'rgba(150,190,255,.2)');
    text(g, 'TCRT5000', w / 2, h / 2 + 0.25, 0.15, '#ffffff', { rot: -Math.PI / 2, weight: 800 });
    text(g, 'VCC GND DO AO', w / 2, h - 0.2, 0.09, '#e4ecff');
    pads(g, 0.33, h - 0.42, 4, 0.25, 0, 0.06);
  }],

  // HC-SR04 mặt trước 4,5 × 2,0 cm
  hcsr04: [4.5, 2.0, (g, w, h) => {
    pcb(g, w, h, '#1b55c4', 'rgba(150,190,255,.2)');
    text(g, 'HC-SR04', w / 2, 0.3, 0.2, '#ffffff', { weight: 800 });
    text(g, 'T', 0.55, 0.3, 0.2, '#ffffff', { weight: 800 });
    text(g, 'R', w - 0.55, 0.3, 0.2, '#ffffff', { weight: 800 });
    text(g, 'Vcc  Trig  Echo  Gnd', w / 2, h - 0.2, 0.13, '#ffffff');
  }],

  // Nhãn pin LiPo — mặt trên 6 × 3,46 cm
  batteryTop: [6, 3.46, (g, w, h) => {
    g.fillStyle = '#f2b400'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 0.04, 600);
    g.fillStyle = '#16181d'; g.fillRect(0, 0, w, 0.55); g.fillRect(0, h - 0.4, w, 0.4);
    text(g, 'LiPo', 0.3, 0.28, 0.32, '#f2b400', { align: 'left', weight: 900 });
    text(g, '3S1P · 25C', w - 0.3, 0.28, 0.22, '#ffffff', { align: 'right' });
    text(g, '11.1V', 0.3, 1.45, 0.95, '#16181d', { align: 'left', weight: 900 });
    text(g, '1500mAh', w - 0.3, 1.5, 0.5, '#16181d', { align: 'right', weight: 800 });
    text(g, 'LITHIUM POLYMER BATTERY', w / 2, 2.5, 0.2, '#3a2c00', { weight: 700 });
    text(g, '⚠ Không sạc quá 4.2V/cell', w / 2, h - 0.2, 0.17, '#f2b400');
  }],
  batteryFront: [6, 2.46, (g, w, h) => {
    g.fillStyle = '#f2b400'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 0.04, 400);
    g.fillStyle = '#16181d'; g.fillRect(0, h - 0.5, w, 0.5);
    text(g, '11.1V  1500mAh  25C', w / 2, 0.95, 0.42, '#16181d', { weight: 900 });
    text(g, 'XT60 · 3S', w / 2, h - 0.25, 0.2, '#f2b400', { weight: 800 });
  }],

  // Nhãn dán quanh thân động cơ (chu vi ≈ 7,6 cm × dài 2,2 cm), nửa sau trong suốt
  motorLabel: [7.6, 2.2, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w * 0.55, h);
    g.fillStyle = '#ef2c48'; g.fillRect(0, 0, w * 0.55, 0.32);
    text(g, 'GA25-370', w * 0.275, 0.9, 0.42, '#1b2230', { weight: 900 });
    text(g, '12V · 280RPM · 1:34', w * 0.275, 1.5, 0.24, '#3b4250');
    text(g, 'DC GEAR MOTOR', w * 0.275, 1.9, 0.17, '#6f6a60');
  }],

  // Bảng chữ trên mặt mica (khắc laser)
  chassis: [20, 20, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,110,130,.55)';
    g.lineWidth = 0.04;
    rrect(g, 0.6, 0.6, w - 1.2, h - 1.2, 0.8); g.stroke();
    text(g, 'SUMO · 20×20', w / 2, h - 1.3, 0.8, 'rgba(0,110,130,.6)', { weight: 800, family: 'Nunito, sans-serif' });
    for (let x = 1; x < w; x++) { g.fillStyle = 'rgba(0,110,130,.5)'; g.fillRect(x, 0.15, 0.03, x % 5 ? 0.25 : 0.45); }
  }],
};

const cache = {};
export function partTexture(key) {
  if (!cache[key]) {
    const [w, h, draw] = DRAW[key];
    cache[key] = canvasTex(w, h, draw);
  }
  return cache[key];
}

// Tấm dán phẳng (decal) đặt sát lên một mặt của linh kiện.
// face: 'top' (nằm ngang, nhìn từ trên) hoặc 'front' (đứng, hướng +z)
const decals = []; // để thay ảnh chụp thật sau
export function decalMat(key, o = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: partTexture(key),
    roughness: o.r ?? 0.55,
    metalness: 0.05,
    transparent: false,
    alphaTest: o.alpha ? 0.5 : 0,
    emissive: 0x000000,
    side: o.side ?? THREE.FrontSide,
  });
  decals.push({ key, mat: m });
  return m;
}

export function decal(key, w, h, face = 'top', o = {}) {
  const m = decalMat(key, o);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  if (face === 'top') mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

// Đọc assets/photos/manifest.json: { "nano": "nano.jpg", ... } — ảnh chụp thẳng mặt, đã cắt sát viền.
export async function loadPhotos() {
  let list;
  try {
    const r = await fetch('assets/photos/manifest.json', { cache: 'no-cache' });
    if (!r.ok) return 0;
    list = await r.json();
  } catch { return 0; }
  const loader = new THREE.TextureLoader();
  let n = 0;
  await Promise.all(Object.entries(list).map(([key, file]) => {
    if (!file || typeof file !== 'string') return null;
    return loader.loadAsync('assets/photos/' + file).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      for (const d of decals) if (d.key === key) { d.mat.map = t; d.mat.needsUpdate = true; }
      n++;
    }).catch(() => {});
  }));
  return n;
}
