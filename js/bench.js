// Bàn kỹ thuật: mặt gỗ + thảm cắt có lưới 1 cm + đồ nghề (đơn vị cm, mặt thảm ở y = 0).
import * as THREE from 'three';

function tex(wPx, hPx, scale, draw) {
  const c = document.createElement('canvas');
  c.width = wPx; c.height = hPx;
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function std(color, r = 0.5, m = 0.1, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...o });
}

function shadowed(m) {
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}

// ---------- Mặt bàn gỗ ----------
function woodTexture() {
  const S = 10; // px / cm, ô 100 × 100 cm
  const t = tex(1000, 1000, S, (g) => {
    g.fillStyle = '#d8b788';
    g.fillRect(0, 0, 100, 100);
    for (let p = 0; p < 5; p++) {
      const y0 = p * 20;
      const tone = ['#d4b081', '#dcbd8f', '#cfa979', '#d9b98a', '#d2ad7d'][p];
      g.fillStyle = tone;
      g.fillRect(0, y0, 100, 20);
      for (let i = 0; i < 46; i++) {
        const y = y0 + Math.random() * 20;
        const amp = 0.2 + Math.random() * 0.7, f = 0.02 + Math.random() * 0.06, ph = Math.random() * 6;
        g.strokeStyle = Math.random() < 0.6 ? 'rgba(120,80,40,.16)' : 'rgba(255,240,215,.18)';
        g.lineWidth = 0.05 + Math.random() * 0.18;
        g.beginPath();
        for (let x = 0; x <= 100; x += 2) g.lineTo(x, y + Math.sin(x * f + ph) * amp);
        g.stroke();
      }
      g.fillStyle = 'rgba(90,60,30,.35)';
      g.fillRect(0, y0, 100, 0.15); // khe ván
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

// ---------- Thảm cắt ----------
const MAT_W = 110, MAT_H = 76, M = 3; // lề chữ số 3 cm
function matTexture() {
  const S = 20;
  return tex(MAT_W * S, MAT_H * S, S, (g) => {
    g.beginPath(); g.roundRect(0, 0, MAT_W, MAT_H, 2.2); g.clip();
    g.fillStyle = '#1f5b52';
    g.fillRect(0, 0, MAT_W, MAT_H);
    // vết dao & sờn
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * MAT_W, y = Math.random() * MAT_H, a = Math.random() * Math.PI, l = 1 + Math.random() * 6;
      g.strokeStyle = `rgba(200,235,225,${0.03 + Math.random() * 0.05})`;
      g.lineWidth = 0.03;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // lưới 1 cm / 5 cm
    for (let x = M; x <= MAT_W - M + 0.01; x++) {
      const major = (x - M) % 5 === 0;
      g.strokeStyle = major ? 'rgba(215,245,235,.42)' : 'rgba(215,245,235,.17)';
      g.lineWidth = major ? 0.07 : 0.035;
      g.beginPath(); g.moveTo(x, M); g.lineTo(x, MAT_H - M); g.stroke();
    }
    for (let y = M; y <= MAT_H - M + 0.01; y++) {
      const major = (y - M) % 5 === 0;
      g.strokeStyle = major ? 'rgba(215,245,235,.42)' : 'rgba(215,245,235,.17)';
      g.lineWidth = major ? 0.07 : 0.035;
      g.beginPath(); g.moveTo(M, y); g.lineTo(MAT_W - M, y); g.stroke();
    }
    // số đo ở lề
    g.fillStyle = 'rgba(225,248,240,.75)';
    g.font = '700 1.1px Nunito, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let x = M, n = 0; x <= MAT_W - M; x += 5, n += 5) { g.fillText(n, x, M / 2); g.fillText(n, x, MAT_H - M / 2); }
    for (let y = M, n = 0; y <= MAT_H - M; y += 5, n += 5) { g.fillText(n, M / 2, y); g.fillText(n, MAT_W - M / 2, y); }
    // đường góc 45° / 60° + cung tròn
    g.setLineDash([0.6, 0.4]);
    g.strokeStyle = 'rgba(242,190,60,.55)';
    g.lineWidth = 0.06;
    for (const deg of [30, 45, 60]) {
      const a = (deg * Math.PI) / 180;
      g.beginPath(); g.moveTo(M, MAT_H - M); g.lineTo(M + Math.cos(a) * 60, MAT_H - M - Math.sin(a) * 60); g.stroke();
      g.beginPath(); g.moveTo(MAT_W - M, M); g.lineTo(MAT_W - M - Math.cos(a) * 60, M + Math.sin(a) * 60); g.stroke();
    }
    g.setLineDash([]);
    g.strokeStyle = 'rgba(215,245,235,.35)';
    for (const r of [10, 20]) { g.beginPath(); g.arc(MAT_W - M, MAT_H - M, r, Math.PI, Math.PI * 1.5); g.stroke(); }
    g.fillStyle = 'rgba(242,190,60,.7)';
    g.font = '700 0.9px Nunito, Arial, sans-serif';
    g.fillText('45°', M + 9, MAT_H - M - 7.6);
    g.fillText('60°', M + 4.6, MAT_H - M - 9.6);
    g.fillStyle = 'rgba(225,248,240,.6)';
    g.font = '800 1px Nunito, Arial, sans-serif';
    g.textAlign = 'left';
    g.fillText('SELF-HEALING CUTTING MAT · 1 cm GRID', M + 1, MAT_H - M + 1.6 - 0.1);
  });
}

// ---------- Đồ nghề ----------
function steelRuler() {
  const g = new THREE.Group();
  const t = tex(1200, 100, 40, (c) => {
    c.fillStyle = '#c9d0d8'; c.fillRect(0, 0, 30, 2.5);
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; c.fillRect(Math.random() * 30, Math.random() * 2.5, 2, 0.02); }
    c.fillStyle = '#1b2230';
    for (let mm = 0; mm <= 290; mm++) {
      const x = 0.5 + mm / 10;
      const h = mm % 10 === 0 ? 0.7 : mm % 5 === 0 ? 0.5 : 0.3;
      c.fillRect(x - 0.01, 0, 0.02, h);
    }
    c.font = '700 0.45px Nunito, Arial, sans-serif'; c.textAlign = 'center';
    for (let cm = 0; cm <= 29; cm++) c.fillText(cm, 0.5 + cm, 1.15);
    c.font = '800 0.35px Nunito, Arial, sans-serif'; c.textAlign = 'left';
    c.fillText('STAINLESS · 300 mm', 1, 2.0);
  });
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 2.5), [
    std('#aeb6c0', 0.3, 0.9), std('#aeb6c0', 0.3, 0.9),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.6 }), std('#aeb6c0', 0.3, 0.9),
    std('#aeb6c0', 0.3, 0.9), std('#aeb6c0', 0.3, 0.9),
  ]);
  ruler.position.y = 0.04;
  g.add(ruler);
  return shadowed(g);
}

function screwdriver() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.1, 9, 8), std('#ef2c48', 0.35, 0.05));
  handle.rotation.z = Math.PI / 2; handle.position.x = -4.5;
  g.add(handle);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3.2, 8), std('#16181d', 0.8));
  grip.rotation.z = Math.PI / 2; grip.position.x = -6.4;
  g.add(grip);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.25, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#ef2c48', 0.35));
  cap.rotation.z = Math.PI / 2; cap.position.x = -9;
  g.add(cap);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 1, 16), std('#c9d0d8', 0.25, 0.95));
  ferrule.rotation.z = -Math.PI / 2; ferrule.position.x = 0.4;
  g.add(ferrule);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 10, 16), std('#d5dbe3', 0.2, 0.95));
  shaft.rotation.z = Math.PI / 2; shaft.position.x = 5.9;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.6), std('#2b2f36', 0.3, 0.9));
  tip.position.x = 11.4;
  g.add(tip);
  g.position.y = 1.25;
  return shadowed(g);
}

function pliers() {
  const g = new THREE.Group();
  const steel = std('#b9c1cc', 0.28, 0.92);
  const rubber = std('#00a6c2', 0.6, 0.05);
  const jaw = new THREE.Shape();
  jaw.moveTo(-0.6, -0.75); jaw.lineTo(5.2, -0.2); jaw.quadraticCurveTo(5.6, 0, 5.2, 0.12); jaw.lineTo(-0.6, 0.75); jaw.lineTo(-0.6, -0.75);
  const head = new THREE.Mesh(new THREE.ExtrudeGeometry(jaw, { depth: 0.7, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }), steel);
  head.rotation.x = -Math.PI / 2;
  head.position.y = 0.1;
  g.add(head);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 20), std('#8d96a3', 0.3, 0.9));
  pin.position.set(0, 0.45, 0);
  g.add(pin);
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.4, 0.45, s * 0.35),
      new THREE.Vector3(-3.5, 0.45, s * 1.0),
      new THREE.Vector3(-8, 0.45, s * 1.9),
      new THREE.Vector3(-12, 0.45, s * 2.3),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.38, 10), steel));
    const gripCurve = new THREE.CatmullRomCurve3(curve.getPoints(30).slice(9));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(gripCurve, 30, 0.62, 12), rubber));
  }
  g.position.y = 0.2;
  return shadowed(g);
}

function solderingIron() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.85, 9, 20), std('#2a3140', 0.55));
  handle.rotation.z = Math.PI / 2; handle.position.x = -4.5;
  g.add(handle);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 24), std('#ef2c48', 0.5));
    ring.rotation.y = Math.PI / 2; ring.position.x = -1.6 - i * 0.55;
    g.add(ring);
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 5, 20), std('#cfd5dc', 0.25, 0.95));
  barrel.rotation.z = Math.PI / 2; barrel.position.x = 2.5;
  g.add(barrel);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.6, 20), std('#6b5a44', 0.35, 0.85));
  tip.rotation.z = -Math.PI / 2; tip.position.x = 6.3;
  g.add(tip);
  g.position.y = 1.0;
  // dây nguồn
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9, 1.0, 0), new THREE.Vector3(-12, 0.3, 1.5), new THREE.Vector3(-15, 0.3, -2),
    new THREE.Vector3(-19, 0.3, 1), new THREE.Vector3(-24, 0.3, -1),
  ]);
  const wrap = new THREE.Group();
  wrap.add(g);
  const c = new THREE.Mesh(new THREE.TubeGeometry(cable, 60, 0.3, 8), std('#1b1d22', 0.8));
  c.position.y = 0; c.geometry.translate(0, -1.0, 0); c.position.y = 1.0;
  wrap.add(c);
  return shadowed(wrap);
}

function multimeter() {
  const g = new THREE.Group();
  const W = 9, H = 16, D = 3.2;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2 + 1.2, -H / 2);
  shape.lineTo(W / 2 - 1.2, -H / 2); shape.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + 1.2);
  shape.lineTo(W / 2, H / 2 - 1.2); shape.quadraticCurveTo(W / 2, H / 2, W / 2 - 1.2, H / 2);
  shape.lineTo(-W / 2 + 1.2, H / 2); shape.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - 1.2);
  shape.lineTo(-W / 2, -H / 2 + 1.2); shape.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + 1.2, -H / 2);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 3 }), std('#f2b400', 0.55));
  body.rotation.x = -Math.PI / 2;
  body.position.y = 0.35;
  g.add(body);
  const face = tex(450, 800, 50, (c) => {
    c.fillStyle = '#1e2229'; c.beginPath(); c.roundRect(0, 0, 9, 16, 0.6); c.fill();
    c.fillStyle = '#b9d2b4'; c.beginPath(); c.roundRect(0.8, 0.8, 7.4, 3.6, 0.3); c.fill();
    c.fillStyle = '#1b2230'; c.font = '800 2.2px Nunito, Arial, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText('11.10', 7.6, 2.75);
    c.font = '800 0.7px Nunito, Arial, sans-serif'; c.textAlign = 'left'; c.fillText('DC V', 1.1, 1.45);
    c.fillStyle = '#e8ecef'; c.font = '700 0.55px Nunito, Arial, sans-serif'; c.textAlign = 'center';
    const labels = ['OFF', 'V⎓', 'V~', 'Ω', '◂))', 'A', 'mA', 'hFE'];
    labels.forEach((s, i) => { const a = -Math.PI / 2 + (i - 3.5) * 0.42; c.fillText(s, 4.5 + Math.cos(a) * 3.3, 8.6 + Math.sin(a) * 3.3); });
    c.fillStyle = '#f2b400'; c.fillText('DIGITAL MULTIMETER', 4.5, 15.2);
    for (const [x, col] of [[1.9, '#ef2c48'], [4.5, '#16181d'], [7.1, '#ef2c48']]) {
      c.fillStyle = '#555c66'; c.beginPath(); c.arc(x, 13.6, 0.62, 0, Math.PI * 2); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(x, 13.6, 0.38, 0, Math.PI * 2); c.fill();
    }
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.6, H - 0.6), new THREE.MeshStandardMaterial({ map: face, roughness: 0.45 }));
  facePlane.rotation.x = -Math.PI / 2;
  facePlane.position.y = 0.35 + D + 0.36;
  g.add(facePlane);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.8, 32), std('#16181d', 0.5));
  dial.position.set(0, facePlane.position.y + 0.3, -0.33);
  g.add(dial);
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 3.2), std('#2b2f36', 0.5));
  knob.position.set(0, dial.position.y + 0.55, -0.33); knob.rotation.y = 0.42;
  g.add(knob);
  // que đo
  const top = facePlane.position.y;
  for (const [x, col, end] of [[-2.6, '#ef2c48', [-6, 0.3, 14]], [0, '#16181d', [3, 0.3, 15]]]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, top + 0.3, 5.0), new THREE.Vector3(x, top + 1.2, 7.5), new THREE.Vector3(x * 1.2, 0.4, 10.5), new THREE.Vector3(...end),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.22, 8), std(col, 0.6)));
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 6, 14), std(col, 0.45));
    probe.rotation.z = Math.PI / 2; probe.position.set(end[0] + 3.2, 0.42, end[2]);
    g.add(probe);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), std('#d5dbe3', 0.2, 0.95));
    needle.rotation.z = Math.PI / 2; needle.position.set(end[0] + 7.3, 0.42, end[2]);
    g.add(needle);
  }
  return shadowed(g);
}

function solderSpool() {
  const g = new THREE.Group();
  const flange = std('#ef2c48', 0.45);
  for (const y of [0.15, 2.45]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 40), flange);
    f.position.y = y; g.add(f);
  }
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 2.0, 40), std('#c7ccd3', 0.3, 0.9));
  wire.position.y = 1.3; g.add(wire);
  for (let i = 0; i < 9; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.08, 6, 40), std('#dde2e8', 0.25, 0.9));
    t.rotation.x = Math.PI / 2; t.position.y = 0.45 + i * 0.22; g.add(t);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.62, 24), std('#1b1d22', 0.6));
  hub.position.y = 1.3; g.add(hub);
  // sợi thiếc thả ra
  const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(2.6, 1.3, 0), new THREE.Vector3(4.5, 0.2, 1.5), new THREE.Vector3(8, 0.1, 0.5), new THREE.Vector3(10.5, 0.1, 2.5)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 30, 0.08, 6), std('#dde2e8', 0.25, 0.9)));
  return shadowed(g);
}

function wireSpool(color) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(3.4 - i * 0.12, 0.16, 8, 48), std(color, 0.55));
    t.rotation.x = Math.PI / 2; t.position.y = 0.16 + i * 0.3; t.rotation.z = i * 0.4;
    g.add(t);
  }
  return shadowed(g);
}

function screws() {
  const g = new THREE.Group();
  const brass = std('#c9a54c', 0.3, 0.85);
  const steel = std('#c4ccd8', 0.3, 0.9);
  const spots = [[0, 0], [2.2, 0.8], [1.0, 2.3], [3.4, 2.6], [-1.2, 1.8], [2.6, -1.4]];
  spots.forEach(([x, z], i) => {
    if (i % 2) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 6), brass); // cột đồng M3
      s.rotation.z = Math.PI / 2; s.rotation.y = i; s.position.set(x, 0.32, z);
      g.add(s);
    } else {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), steel);
      head.position.set(x, 0.1, z); g.add(head);
      const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 10), steel);
      shank.rotation.z = Math.PI / 2; shank.rotation.y = i; shank.position.set(x + 0.4, 0.15, z);
      g.add(shank);
    }
  });
  return shadowed(g);
}

export function createBench() {
  const bench = new THREE.Group();

  const table = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.32;
  table.receiveShadow = true;
  bench.add(table);

  const matTop = new THREE.Mesh(new THREE.PlaneGeometry(MAT_W, MAT_H), new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 0.92, alphaTest: 0.5 }));
  matTop.rotation.x = -Math.PI / 2;
  matTop.position.y = 0.001;
  matTop.receiveShadow = true;
  bench.add(matTop);
  const edge = new THREE.Shape();
  edge.moveTo(-MAT_W / 2 + 2.2, -MAT_H / 2);
  edge.lineTo(MAT_W / 2 - 2.2, -MAT_H / 2); edge.quadraticCurveTo(MAT_W / 2, -MAT_H / 2, MAT_W / 2, -MAT_H / 2 + 2.2);
  edge.lineTo(MAT_W / 2, MAT_H / 2 - 2.2); edge.quadraticCurveTo(MAT_W / 2, MAT_H / 2, MAT_W / 2 - 2.2, MAT_H / 2);
  edge.lineTo(-MAT_W / 2 + 2.2, MAT_H / 2); edge.quadraticCurveTo(-MAT_W / 2, MAT_H / 2, -MAT_W / 2, MAT_H / 2 - 2.2);
  edge.lineTo(-MAT_W / 2, -MAT_H / 2 + 2.2); edge.quadraticCurveTo(-MAT_W / 2, -MAT_H / 2, -MAT_W / 2 + 2.2, -MAT_H / 2);
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(edge, { depth: 0.3, bevelEnabled: false }), std('#17473f', 0.9));
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = -0.31;
  slab.receiveShadow = true;
  bench.add(slab);

  const place = (obj, x, z, ry = 0) => { obj.position.x = x; obj.position.z = z; obj.rotation.y = ry; bench.add(obj); return obj; };
  place(steelRuler(), 4, 30, 0.04);
  place(screwdriver(), 33, 12, -1.0);
  place(pliers(), 36, -20, 2.5);
  place(multimeter(), -36, -12, 0.35);
  place(solderingIron(), -26, 24, 0.55);
  place(solderSpool(), -14, 34, 0);
  place(wireSpool('#ef2c48'), 22, -32, 0);
  place(wireSpool('#1b1d22'), 29, -29, 0.5).position.y = 0;
  place(screws(), 20, 26, 0.3);
  return bench;
}
